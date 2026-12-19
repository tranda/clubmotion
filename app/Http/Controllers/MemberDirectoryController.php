<?php

namespace App\Http\Controllers;

use App\Models\Member;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;

// Members directory: active members who agreed to show their photo, phone and email to
// other members. Members change their own phone and consent; everything else stays with staff.
class MemberDirectoryController extends Controller
{
    public function index(Request $request)
    {
        if (!self::ready()) {
            return Inertia::render('Directory/Index', ['ready' => false, 'members' => [], 'me' => null]);
        }

        $members = Member::with('category')
            ->where('is_active', true)
            ->where('directory_consent', true)
            ->orderBy('name')
            ->get()
            ->map(fn ($m) => [
                'id' => $m->id,
                'name' => $m->name,
                'image' => $m->image,
                'phone' => $m->phone,
                'email' => $m->email,
                'category' => $m->category->category_name ?? null,
            ]);

        $own = $request->user()->member;

        return Inertia::render('Directory/Index', [
            'ready' => true,
            'members' => $members,
            'me' => $own ? ['id' => $own->id, 'listed' => (bool) $own->directory_consent && $own->is_active] : null,
        ]);
    }

    public function updateOwnContact(Request $request)
    {
        $member = $request->user()->member;
        if (!$member) abort(404, __('Member profile not found'));
        if (!self::ready()) abort(503, __('Run the database updates first.'));

        $data = $request->validate([
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+()\/\-\s]*$/'],
            'directory_consent' => 'required|boolean',
        ], [
            'phone.regex' => __('Use only digits, spaces and + ( ) - /.'),
        ]);

        $consent = (bool) $data['directory_consent'];
        $member->phone = $data['phone'];
        if ($consent !== (bool) $member->directory_consent) {
            $member->directory_consent = $consent;
            $member->directory_consent_at = $consent ? now() : null;
        }
        $member->save();

        return back()->with('success', __('Your contact details were saved.'));
    }

    // False until the directory database update has run on this server.
    public static function ready(): bool
    {
        return Schema::hasColumn('members', 'directory_consent');
    }
}
