<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SessionAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_and_receives_default_categories(): void
    {
        $response = $this->post('/register', [
            'name' => 'Raka',
            'email' => 'raka@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertRedirect(route('dashboard'));
        $this->assertAuthenticated();

        $user = User::query()->where('email', 'raka@example.com')->firstOrFail();
        $this->assertGreaterThan(0, $user->categories()->count());
    }

    public function test_user_can_login_and_logout(): void
    {
        $user = User::factory()->create([
            'password' => 'secret123',
        ]);

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'secret123',
        ])->assertRedirect(route('dashboard'));

        $this->assertAuthenticatedAs($user);

        $this->post('/logout')->assertRedirect(route('login'));
        $this->assertGuest();
    }

    public function test_locale_toggle_persists_in_session(): void
    {
        $this->post('/locale', ['locale' => 'en'])->assertRedirect();
        $this->assertSame('en', session('locale'));

        $this->post('/locale', ['locale' => 'fr'])->assertSessionHasErrors('locale');
    }
}
