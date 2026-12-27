<?php

namespace App\Http\Controllers;

use App\Http\Requests\Person\StorePersonRequest;
use App\Http\Requests\Person\UpdatePersonRequest;
use App\Models\Person;
use App\Services\PersonService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;

class PersonController extends Controller
{
    public function __construct(
        private readonly PersonService $personService,
    ) {}

    public function store(StorePersonRequest $request): RedirectResponse
    {
        $this->personService->create($request->user(), $request->validated());

        return back()->with('success', __('messages.person_created'));
    }

    public function update(UpdatePersonRequest $request, Person $person): RedirectResponse
    {
        $this->personService->update($person, $request->validated());

        return back()->with('success', __('messages.person_updated'));
    }

    public function destroy(Person $person): RedirectResponse
    {
        Gate::authorize('delete', $person);
        $this->personService->delete($person);

        return back()->with('success', __('messages.person_deleted'));
    }
}
