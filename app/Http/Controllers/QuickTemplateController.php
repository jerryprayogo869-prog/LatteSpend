<?php

namespace App\Http\Controllers;

use App\Http\Requests\QuickTemplate\StoreQuickTemplateRequest;
use App\Http\Requests\QuickTemplate\UpdateQuickTemplateRequest;
use App\Models\QuickTemplate;
use App\Services\QuickTemplateService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class QuickTemplateController extends Controller
{
    public function __construct(
        private readonly QuickTemplateService $templateService,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();

        $templates = $user->quickTemplates()
            ->with(['account:id,name,currency_code,archived_at', 'category:id,name,type,icon,color'])
            ->orderBy('name')
            ->get()
            ->map(fn (QuickTemplate $template): array => [
                'id' => $template->id,
                'name' => $template->name,
                'icon' => $template->icon,
                'amount' => $template->amount,
                'currency_code' => $template->currency_code,
                'description' => $template->description,
                'account_id' => $template->account_id,
                'category_id' => $template->category_id,
                'account' => $template->account ? [
                    'id' => $template->account->id,
                    'name' => $template->account->name,
                    'currency_code' => $template->account->currency_code,
                    'is_archived' => $template->account->archived_at !== null,
                ] : null,
                'category' => $template->category ? [
                    'id' => $template->category->id,
                    'name' => $template->category->name,
                    'type' => $template->category->type,
                    'icon' => $template->category->icon,
                    'color' => $template->category->color,
                ] : null,
            ])->values();

        return Inertia::render('Templates/Index', [
            'templates' => $templates,
            'accounts' => $user->accounts()->whereNull('archived_at')->orderBy('name')->get(['id', 'name', 'currency_code']),
            'categories' => $user->categories()->orderBy('type')->orderBy('name')->get(['id', 'name', 'type', 'icon', 'color']),
        ]);
    }

    public function store(StoreQuickTemplateRequest $request): RedirectResponse
    {
        $this->templateService->create($request->user(), $request->validated());

        return back()->with('success', __('messages.template_created'));
    }

    public function update(UpdateQuickTemplateRequest $request, QuickTemplate $template): RedirectResponse
    {
        $this->templateService->update($request->user(), $template, $request->validated());

        return back()->with('success', __('messages.template_updated'));
    }

    public function execute(Request $request, QuickTemplate $template): RedirectResponse
    {
        Gate::authorize('view', $template);
        $date = $request->validate([
            'date' => ['nullable', 'date'],
        ])['date'] ?? null;

        $this->templateService->execute($request->user(), $template, $date);

        return back()->with('success', __('messages.template_executed'));
    }

    public function destroy(QuickTemplate $template): RedirectResponse
    {
        Gate::authorize('delete', $template);
        $this->templateService->delete($template);

        return back()->with('success', __('messages.template_deleted'));
    }
}
