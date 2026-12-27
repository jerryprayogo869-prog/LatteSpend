<?php

namespace App\Services;

use InvalidArgumentException;

/**
 * Pure calculator for proportional split-bill tax, service, and rounding allocation (SF-09).
 *
 * Implements:
 * - ratio_person = subtotal_person / subtotal_items_all
 * - total_person = subtotal_person + allocated_tax + allocated_service
 * Any final rounding residual is assigned to the account owner (self), or to the
 * friend with the largest subtotal when the owner has zero share, guaranteeing that
 * all shares sum exactly to the receipt total.
 */
class SplitBillCalculator
{
    private const SCALE = 4;

    private const RATIO_SCALE = 10;

    /**
     * Calculate exact per-participant shares including proportional tax and service.
     *
     * @param  array<int, array{subtotal: numeric-string|int|float, allocations: array<int, array{person_id: int, allocated_amount: numeric-string|int|float}>}>  $items
     * @return array{
     *     self: array{subtotal: string, tax: string, service: string, total: string},
     *     people: array<int, array{subtotal: string, tax: string, service: string, total: string}>,
     *     total: string
     * }
     */
    public function calculate(array $items, string $taxAmount, string $serviceAmount, string $totalAmount): array
    {
        $tax = $this->normalize($taxAmount);
        $service = $this->normalize($serviceAmount);
        $total = $this->normalize($totalAmount);

        $subtotalAll = '0.0000';
        $selfSubtotal = '0.0000';
        /** @var array<int, string> $peopleSubtotals */
        $peopleSubtotals = [];

        foreach ($items as $index => $item) {
            $itemSubtotal = $this->normalize((string) $item['subtotal']);

            if (bccomp($itemSubtotal, '0', self::SCALE) < 0) {
                throw new InvalidArgumentException("Item #{$index} subtotal cannot be negative.");
            }

            $subtotalAll = bcadd($subtotalAll, $itemSubtotal, self::SCALE);
            $allocatedForItem = '0.0000';

            foreach ($item['allocations'] as $allocation) {
                $personId = (int) $allocation['person_id'];
                $amount = $this->normalize((string) $allocation['allocated_amount']);

                if (bccomp($amount, '0', self::SCALE) < 0) {
                    throw new InvalidArgumentException("Allocation amount for person {$personId} cannot be negative.");
                }

                $allocatedForItem = bcadd($allocatedForItem, $amount, self::SCALE);

                if (bccomp($amount, '0', self::SCALE) > 0) {
                    $peopleSubtotals[$personId] = bcadd($peopleSubtotals[$personId] ?? '0.0000', $amount, self::SCALE);
                }
            }

            if (bccomp($allocatedForItem, $itemSubtotal, self::SCALE) > 0) {
                throw new InvalidArgumentException("Allocations for item #{$index} exceed its subtotal.");
            }

            // The unallocated remainder of each item belongs to the paying account owner.
            $ownerRemainder = bcsub($itemSubtotal, $allocatedForItem, self::SCALE);
            $selfSubtotal = bcadd($selfSubtotal, $ownerRemainder, self::SCALE);
        }

        if (bccomp($subtotalAll, '0', self::SCALE) <= 0) {
            throw new InvalidArgumentException('Total items subtotal must be greater than zero.');
        }

        $expectedTotal = bcadd(bcadd($subtotalAll, $tax, self::SCALE), $service, self::SCALE);

        if (bccomp($expectedTotal, $total, self::SCALE) !== 0) {
            throw new InvalidArgumentException('Subtotal plus tax and service must equal the transaction total.');
        }

        $selfShare = $this->computeParticipantShare($selfSubtotal, $subtotalAll, $tax, $service);
        $peopleShares = [];

        $allocatedTotalSum = $selfShare['total'];

        foreach ($peopleSubtotals as $personId => $personSubtotal) {
            $share = $this->computeParticipantShare($personSubtotal, $subtotalAll, $tax, $service);
            $peopleShares[$personId] = $share;
            $allocatedTotalSum = bcadd($allocatedTotalSum, $share['total'], self::SCALE);
        }

        // Reconcile any rounding residual so all shares sum exactly to the receipt total.
        $residual = bcsub($total, $allocatedTotalSum, self::SCALE);

        if (bccomp($residual, '0', self::SCALE) !== 0) {
            if (bccomp($selfSubtotal, '0', self::SCALE) > 0 || $peopleShares === []) {
                $selfShare['total'] = bcadd($selfShare['total'], $residual, self::SCALE);
            } else {
                $largestPersonId = $this->findLargestParticipantId($peopleSubtotals);
                $peopleShares[$largestPersonId]['total'] = bcadd(
                    $peopleShares[$largestPersonId]['total'],
                    $residual,
                    self::SCALE,
                );
            }
        }

        ksort($peopleShares);

        return [
            'self' => $selfShare,
            'people' => $peopleShares,
            'total' => $total,
        ];
    }

    /**
     * Compute one participant's proportional tax, service, and total rounded to 2 decimal places.
     *
     * @return array{subtotal: string, tax: string, service: string, total: string}
     */
    private function computeParticipantShare(string $subtotal, string $subtotalAll, string $tax, string $service): array
    {
        if (bccomp($subtotal, '0', self::SCALE) === 0) {
            return [
                'subtotal' => '0.0000',
                'tax' => '0.0000',
                'service' => '0.0000',
                'total' => '0.0000',
            ];
        }

        $ratio = bcdiv($subtotal, $subtotalAll, self::RATIO_SCALE);
        $allocatedTax = $this->roundToScale(bcmul($ratio, $tax, self::RATIO_SCALE));
        $allocatedService = $this->roundToScale(bcmul($ratio, $service, self::RATIO_SCALE));
        $participantTotal = bcadd(bcadd($subtotal, $allocatedTax, self::SCALE), $allocatedService, self::SCALE);

        return [
            'subtotal' => $subtotal,
            'tax' => $allocatedTax,
            'service' => $allocatedService,
            'total' => $participantTotal,
        ];
    }

    /**
     * Find the participant ID carrying the largest subtotal for residual assignment.
     *
     * @param  array<int, string>  $peopleSubtotals
     */
    private function findLargestParticipantId(array $peopleSubtotals): int
    {
        $selectedId = array_key_first($peopleSubtotals);
        $largestAmount = $peopleSubtotals[$selectedId];

        foreach ($peopleSubtotals as $personId => $subtotal) {
            if (bccomp($subtotal, $largestAmount, self::SCALE) > 0) {
                $selectedId = $personId;
                $largestAmount = $subtotal;
            }
        }

        return (int) $selectedId;
    }

    /**
     * Round a high-precision decimal string to 2 decimal places formatted at scale 4.
     */
    private function roundToScale(string $value): string
    {
        return number_format(round((float) $value, 2), self::SCALE, '.', '');
    }

    /**
     * Normalize a numeric string to scale 4.
     */
    private function normalize(string $value): string
    {
        return number_format((float) $value, self::SCALE, '.', '');
    }
}
