<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\MemberController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\AchievementsController;
use App\Models\Member;
use Inertia\Inertia;
use Carbon\Carbon;

// Guest-only routes (login)
Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
    // Sign in with a passkey (counted apart from password attempts)
    Route::post('/passkeys/login/options', [App\Http\Controllers\PasskeyController::class, 'loginOptions'])->middleware('throttle:30,1,passkey-options')->name('passkeys.login.options');
    Route::post('/passkeys/login', [App\Http\Controllers\PasskeyController::class, 'login'])->middleware('throttle:20,1,passkey-login')->name('passkeys.login');
});

// Language: the dictionary for the browser (no session or cookies, so it can be cached), and the choice.
Route::get('/i18n/{locale}', [App\Http\Controllers\LocaleController::class, 'messages'])->withoutMiddleware('web')->name('i18n');
Route::post('/locale', [App\Http\Controllers\LocaleController::class, 'update'])->name('locale.update');

// Password reset routes (accessible whether logged in or not)
Route::get('/forgot-password', [AuthController::class, 'showForgotPassword'])->name('password.request');
Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1')->name('password.email');
Route::get('/reset-password/{token}', [AuthController::class, 'showResetPassword'])->name('password.reset');
Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:5,1')->name('password.update');

// Public "Join in" request form (accessible without auth)
Route::get('/join', [App\Http\Controllers\JoinRequestController::class, 'create'])->name('join.create');
Route::post('/join', [App\Http\Controllers\JoinRequestController::class, 'store'])->name('join.store');

// CSRF token refresh endpoint (accessible without auth to prevent issues)
Route::get('/csrf-token', function () {
    return response()->json(['token' => csrf_token()]);
});

// Old app link (club.motion.rs/home) that was sent around: send it to the home page.
Route::redirect('/home', '/');

// Authenticated routes
Route::middleware('auth')->group(function () {
    // Logout
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

    // "View as member" (admin only). Stop is reachable by the impersonated user.
    Route::post('/members/{member}/impersonate', [App\Http\Controllers\ImpersonationController::class, 'start'])
        ->middleware('role:admin')->name('impersonate.start');
    Route::get('/impersonate/candidates', [App\Http\Controllers\ImpersonationController::class, 'candidates'])
        ->middleware('role:admin')->name('impersonate.candidates');
    Route::post('/impersonate/stop', [App\Http\Controllers\ImpersonationController::class, 'stop'])->name('impersonate.stop');

    // Home - accessible to all authenticated users
    Route::get('/', function () {
        return Inertia::render('Home', [
            'nextTrainings' => App\Http\Controllers\TrainingController::nextForHome(),
            'nextSession' => App\Http\Controllers\TrainingScheduleController::homeCard(auth()->user()),
            'latestNews' => App\Http\Controllers\NewsController::homeCard(),
            'openPolls' => App\Http\Controllers\PollController::homeCard(auth()->user()),
            'offerPasskey' => App\Http\Controllers\PasskeyController::offerOnHome(request()),
        ]);
    })->name('home');

    // The signed-in user's own passkeys (added and removed on My Profile)
    Route::post('/passkeys/options', [App\Http\Controllers\PasskeyController::class, 'registerOptions'])->middleware('throttle:10,1,passkey-add')->name('passkeys.options');
    Route::post('/passkeys', [App\Http\Controllers\PasskeyController::class, 'store'])->middleware('throttle:10,1,passkey-store')->name('passkeys.store');
    Route::delete('/passkeys/{passkey}', [App\Http\Controllers\PasskeyController::class, 'destroy'])->whereNumber('passkey')->name('passkeys.destroy');

    // The app reports that this user has an active push subscription (at most once a day).
    Route::post('/push/seen', function (Illuminate\Http\Request $request) {
        if (Illuminate\Support\Facades\Schema::hasColumn('users', 'push_seen_at')
            && !$request->session()->has(App\Http\Controllers\ImpersonationController::SESSION_KEY)) {
            $request->user()->forceFill(['push_seen_at' => now()])->saveQuietly();
        }
        return response()->noContent();
    })->name('push.seen');

    // "I'm coming" for the next scheduled training (the signed-in member)
    Route::post('/next-training/signup', [App\Http\Controllers\TrainingScheduleController::class, 'signup'])->name('next-training.signup');
    Route::delete('/next-training/signup', [App\Http\Controllers\TrainingScheduleController::class, 'cancel'])->name('next-training.cancel');
    // Cancel one training of the schedule (bad weather…) or put it back: admins, superusers and coaches.
    Route::middleware('role:admin,superuser,coach')->group(function () {
        Route::post('/schedule/cancellations', [App\Http\Controllers\TrainingScheduleController::class, 'cancelOccurrence'])->name('schedule.cancel');
        Route::delete('/schedule/cancellations', [App\Http\Controllers\TrainingScheduleController::class, 'restoreOccurrence'])->name('schedule.restore');
        Route::get('/schedule/history', [App\Http\Controllers\TrainingScheduleController::class, 'history'])->name('schedule.history');
    });

    // Digital member card - the logged-in member's own card
    Route::get('/my-card', [App\Http\Controllers\MemberCardController::class, 'mine'])->name('card.mine');

    // My Profile - for regular users to see their own data
    Route::get('/my-profile', function () {
        $user = auth()->user();

        if (!$user->member) {
            abort(404, __('Member profile not found'));
        }

        return redirect()->route('members.show', $user->member->id);
    })->name('profile');

    // Member routes - Admin and Superuser can view all, Users redirected to their profile
    Route::middleware('role:admin,superuser,coach')->group(function () {
        Route::get('/members', [MemberController::class, 'index'])->name('members.index');
    });

    // Admin and Superuser only routes (create, edit, delete) - MUST come before {id} route
    Route::middleware('role:admin,superuser')->group(function () {
        Route::get('/members/create', [MemberController::class, 'create'])->name('members.create');
        Route::get('/members/gender-guess', [App\Http\Controllers\MemberGenderController::class, 'preview'])->name('members.gender-guess');
        Route::post('/members/gender-guess', [App\Http\Controllers\MemberGenderController::class, 'apply'])->name('members.gender-guess.apply');
        Route::post('/members', [MemberController::class, 'store'])->name('members.store');
        Route::get('/members/{member}/edit', [MemberController::class, 'edit'])->name('members.edit');
        Route::put('/members/{member}', [MemberController::class, 'update'])->name('members.update');
        Route::delete('/members/{member}', [MemberController::class, 'destroy'])->name('members.destroy');
        Route::get('/members/{member}/card', [App\Http\Controllers\MemberCardController::class, 'show'])->name('members.card');
        Route::post('/members/{member}/reset-password', [MemberController::class, 'resetPassword'])->name('members.reset-password');
        Route::post('/members/{member}/email', [MemberController::class, 'sendEmail'])->name('members.email');
        // Photo history management (revert / delete) - admin & superuser
        Route::post('/members/{member}/image/{image}/revert', [MemberController::class, 'revertImage'])->name('members.image.revert');
        Route::delete('/members/{member}/image/{image}', [MemberController::class, 'deleteImage'])->name('members.image.delete');
    });

    // The member's own phone and Members-directory consent (self-service), and the directory itself.
    Route::put('/my-profile/contact', [App\Http\Controllers\MemberDirectoryController::class, 'updateOwnContact'])->name('profile.contact');
    // Link to share: opens Home at the "I'm coming" card of the next training.
    Route::get('/next-training', function () {
        return App\Http\Controllers\TrainingScheduleController::nextOccurrence()
            ? redirect('/#next-training')
            : redirect('/')->with('error', __('No training is scheduled in the next two weeks.'));
    })->name('next-training');

    Route::get('/directory', [App\Http\Controllers\MemberDirectoryController::class, 'index'])->name('directory');

    // Club news: everyone reads, admins write.
    Route::middleware('role:admin')->group(function () {
        Route::get('/news/create', [App\Http\Controllers\NewsController::class, 'create'])->name('news.create');
        Route::post('/news', [App\Http\Controllers\NewsController::class, 'store'])->name('news.store');
        Route::post('/news/files', [App\Http\Controllers\NewsController::class, 'filesStore'])->name('news.files.store');
        Route::get('/news/{post}/edit', [App\Http\Controllers\NewsController::class, 'edit'])->whereNumber('post')->name('news.edit');
        Route::put('/news/{post}', [App\Http\Controllers\NewsController::class, 'update'])->whereNumber('post')->name('news.update');
        Route::delete('/news/{post}', [App\Http\Controllers\NewsController::class, 'destroy'])->whereNumber('post')->name('news.destroy');
    });
    Route::get('/news', [App\Http\Controllers\NewsController::class, 'index'])->name('news.index');
    Route::get('/news/files/{file}', [App\Http\Controllers\NewsController::class, 'filesShow'])->whereNumber('file')->name('news.files.show');
    Route::get('/news/{post}', [App\Http\Controllers\NewsController::class, 'show'])->whereNumber('post')->name('news.show');

    // Polls: active members vote, admins ask.
    Route::middleware('role:admin')->group(function () {
        Route::get('/polls/create', [App\Http\Controllers\PollController::class, 'create'])->name('polls.create');
        Route::post('/polls', [App\Http\Controllers\PollController::class, 'store'])->name('polls.store');
        Route::get('/polls/{poll}/edit', [App\Http\Controllers\PollController::class, 'edit'])->whereNumber('poll')->name('polls.edit');
        Route::put('/polls/{poll}', [App\Http\Controllers\PollController::class, 'update'])->whereNumber('poll')->name('polls.update');
        Route::post('/polls/{poll}/close', [App\Http\Controllers\PollController::class, 'close'])->whereNumber('poll')->name('polls.close');
        Route::post('/polls/{poll}/reopen', [App\Http\Controllers\PollController::class, 'reopen'])->whereNumber('poll')->name('polls.reopen');
        Route::delete('/polls/{poll}', [App\Http\Controllers\PollController::class, 'destroy'])->whereNumber('poll')->name('polls.destroy');
    });
    Route::get('/polls', [App\Http\Controllers\PollController::class, 'index'])->name('polls.index');
    Route::get('/polls/{poll}', [App\Http\Controllers\PollController::class, 'show'])->whereNumber('poll')->name('polls.show');
    Route::post('/polls/{poll}/vote', [App\Http\Controllers\PollController::class, 'vote'])->whereNumber('poll')->name('polls.vote');

    // Club documents: everyone downloads, admins upload.
    Route::get('/documents', [App\Http\Controllers\DocumentController::class, 'index'])->name('documents.index');
    Route::get('/documents/{document}/file', [App\Http\Controllers\DocumentController::class, 'file'])->whereNumber('document')->name('documents.file');
    Route::middleware('role:admin')->group(function () {
        Route::post('/documents', [App\Http\Controllers\DocumentController::class, 'store'])->name('documents.store');
        Route::post('/documents/{document}', [App\Http\Controllers\DocumentController::class, 'update'])->whereNumber('document')->name('documents.update');
        Route::delete('/documents/{document}', [App\Http\Controllers\DocumentController::class, 'destroy'])->whereNumber('document')->name('documents.destroy');
        Route::post('/documents/{document}/move', [App\Http\Controllers\DocumentController::class, 'move'])->whereNumber('document')->name('documents.move');
    });

    // Update a member's photo - admins/superusers OR the member themselves (self-service).
    Route::post('/members/{member}/image', [MemberController::class, 'updateImage'])->name('members.image.update');

    // Show member - accessible to all authenticated users (must come AFTER /members/create)
    Route::get('/members/{id}', [MemberController::class, 'show'])->name('members.show');

    // Attendance - All users can view, Admin/Superuser can edit
    Route::get('/attendance', [AttendanceController::class, 'index'])->name('attendance.index');
    Route::get('/attendance/yearly', [AttendanceController::class, 'yearly'])->name('attendance.yearly');

    Route::middleware('role:admin,superuser,coach')->group(function () {
        Route::get('/attendance/export', [AttendanceController::class, 'export'])->name('attendance.export');
        Route::get('/attendance/import', [AttendanceController::class, 'showImport'])->name('attendance.import');
        Route::post('/attendance/import', [AttendanceController::class, 'import'])->name('attendance.import.store');
        Route::post('/attendance/sessions', [AttendanceController::class, 'createSession'])->name('attendance.sessions.create');
        Route::put('/attendance/sessions/{id}', [AttendanceController::class, 'updateSession'])->name('attendance.sessions.update');
        Route::post('/attendance/mark', [AttendanceController::class, 'markAttendance'])->name('attendance.mark');
        Route::delete('/attendance/sessions/{id}', [AttendanceController::class, 'deleteSession'])->name('attendance.sessions.delete');
    });

    // Achievements - Combined achievements page (personal + club)
    Route::get('/achievements', [AchievementsController::class, 'index'])
        ->name('achievements.index');

    // Legacy routes for backwards compatibility
    Route::get('/my-achievements', function() {
        return redirect('/achievements');
    });
    Route::get('/club-achievements', function() {
        return redirect('/achievements');
    });

    // Admin & Superuser: Achievements import
    Route::middleware('role:admin,superuser')->group(function () {
        Route::get('/achievements/export', [AchievementsController::class, 'export'])
            ->name('achievements.export');
        Route::get('/achievements/import', [AchievementsController::class, 'showImport'])
            ->name('achievements.import');
        Route::post('/achievements/import', [AchievementsController::class, 'import'])
            ->name('achievements.import.store');

        // Pull achievements from dbcrews
        Route::get('/achievements/pull', [AchievementsController::class, 'showPull'])
            ->name('achievements.pull');
        Route::get('/achievements/dbcrews/teams', [AchievementsController::class, 'dbcrewsTeams'])
            ->name('achievements.dbcrews.teams');
        Route::get('/achievements/dbcrews/competitions', [AchievementsController::class, 'dbcrewsCompetitions'])
            ->name('achievements.dbcrews.competitions');
        Route::post('/achievements/pull', [AchievementsController::class, 'pullFromDbcrews'])
            ->name('achievements.pull.store');

        // Delete all achievements for one event (e.g. clear a renamed event before re-pull)
        Route::delete('/achievements/event', [AchievementsController::class, 'deleteEvent'])
            ->name('achievements.event.delete');
    });

    // Payments - My payments for all authenticated users
    Route::get('/my-payments', [App\Http\Controllers\PaymentController::class, 'myPayments'])
        ->name('payments.mine');

    // Room planner: staff plus participants marked as room editors
    // (checked per competition in CompetitionFeeController::authorizeRoomEditor).
    Route::prefix('payments/competition-fees')->controller(App\Http\Controllers\CompetitionFeeController::class)->group(function () {
        Route::get('/{competition}/room-planner', 'roomPlanner')->name('competition-fees.room-planner');
        Route::put('/{competition}/room-dates', 'updateRoomDates')->name('competition-fees.room-dates');
        Route::put('/participants/{participant}/stay', 'updateStay')->name('competition-fees.participants.stay');
        Route::put('/planner-rooms/{room}/stay', 'updateRoomStay')->name('competition-fees.planner-rooms.stay');
        Route::get('/{competition}/room-plan.pdf', 'roomPlanPdf')->name('competition-fees.room-plan.pdf');
        Route::put('/{competition}/accommodation', 'updateAccommodation')->name('competition-fees.accommodation.update');
        Route::post('/{competition}/room-snapshots', 'storeSnapshot')->name('competition-fees.room-snapshots.store');
        Route::post('/room-snapshots/{snapshot}/restore', 'restoreSnapshot')->name('competition-fees.room-snapshots.restore');
        Route::delete('/room-snapshots/{snapshot}', 'destroySnapshot')->name('competition-fees.room-snapshots.destroy');
        Route::put('/{competition}/rooms-visibility', 'updateRoomsVisibility')->name('competition-fees.rooms.visibility');
        Route::put('/{competition}/rooms', 'updateRooms')->name('competition-fees.rooms.update');
        Route::post('/{competition}/planner-rooms', 'storeRoom')->name('competition-fees.planner-rooms.store');
        Route::post('/{competition}/planner-rooms/generate', 'generateRooms')->name('competition-fees.planner-rooms.generate');
        Route::put('/planner-rooms/{room}', 'updateRoom')->name('competition-fees.planner-rooms.update');
        Route::delete('/planner-rooms/{room}', 'destroyRoom')->name('competition-fees.planner-rooms.destroy');
        Route::put('/participants/{participant}/room', 'assignRoom')->name('competition-fees.participants.room');
        Route::put('/participants/{participant}/split', 'splitExtra')->name('competition-fees.participants.split');
    });

    // Admin & Superuser: Full payment management
    Route::middleware('role:admin,superuser')->group(function () {
        // Payment grid
        Route::get('/payments', [App\Http\Controllers\PaymentController::class, 'index'])
            ->name('payments.index');

        // Competition fees (separate from membership payments)
        Route::prefix('payments/competition-fees')->controller(App\Http\Controllers\CompetitionFeeController::class)->group(function () {
            Route::get('/', 'index')->name('competition-fees.index');
            Route::post('/', 'store')->name('competition-fees.store');
            Route::get('/{competition}', 'show')->name('competition-fees.show');
            Route::put('/{competition}', 'update')->name('competition-fees.update');
            Route::delete('/{competition}', 'destroy')->name('competition-fees.destroy');
            Route::get('/{competition}/export', 'export')->name('competition-fees.export');
            Route::post('/{competition}/organizer-payments', 'storeOrganizerPayment')->name('competition-fees.organizer-payments.store');
            Route::put('/organizer-payments/{payment}', 'updateOrganizerPayment')->name('competition-fees.organizer-payments.update');
            Route::delete('/organizer-payments/{payment}', 'destroyOrganizerPayment')->name('competition-fees.organizer-payments.destroy');
            Route::post('/{competition}/apply-accommodation', 'applyAccommodation')->name('competition-fees.accommodation.apply');
            Route::post('/{competition}/participants', 'addParticipants')->name('competition-fees.participants.store');
            Route::put('/participants/{participant}', 'updateParticipant')->name('competition-fees.participants.update');
            Route::delete('/participants/{participant}', 'destroyParticipant')->name('competition-fees.participants.destroy');
            Route::post('/participants/{participant}/payments', 'storePayment')->name('competition-fees.payments.store');
            Route::put('/payments/{payment}', 'updatePayment')->name('competition-fees.payments.update');
            Route::delete('/payments/{payment}', 'destroyPayment')->name('competition-fees.payments.destroy');
        });

        // Initialize year
        Route::get('/payments/initialize', [App\Http\Controllers\PaymentController::class, 'showInitialize'])
            ->name('payments.initialize');
        Route::post('/payments/initialize', [App\Http\Controllers\PaymentController::class, 'initialize'])
            ->name('payments.initialize.store');

        // Import/Export
        Route::get('/payments/import', [App\Http\Controllers\PaymentController::class, 'showImport'])
            ->name('payments.import');
        Route::post('/payments/import', [App\Http\Controllers\PaymentController::class, 'import'])
            ->name('payments.import.store');
        Route::get('/payments/export-template/{year}', [App\Http\Controllers\PaymentController::class, 'exportTemplate'])
            ->name('payments.export.template');

        // Member payment history
        Route::get('/payments/member/{member}', [App\Http\Controllers\PaymentController::class, 'memberHistory'])
            ->name('payments.member');

        // Rate presets management
        Route::get('/payments/presets', [App\Http\Controllers\PaymentController::class, 'showPresets'])
            ->name('payments.presets');
        Route::post('/payments/presets', [App\Http\Controllers\PaymentController::class, 'storePreset'])
            ->name('payments.presets.store');
        Route::put('/payments/presets/{preset}', [App\Http\Controllers\PaymentController::class, 'updatePreset'])
            ->name('payments.presets.update');
        Route::delete('/payments/presets/{preset}', [App\Http\Controllers\PaymentController::class, 'destroyPreset'])
            ->name('payments.presets.destroy');
        Route::post('/payments/presets/reorder', [App\Http\Controllers\PaymentController::class, 'reorderPresets'])
            ->name('payments.presets.reorder');

        // Annual payment settings
        Route::get('/payments/annual-settings', [App\Http\Controllers\PaymentController::class, 'showAnnualSettings'])
            ->name('payments.annual.settings');
        Route::put('/payments/annual-settings', [App\Http\Controllers\PaymentController::class, 'updateAnnualSettings'])
            ->name('payments.annual.settings.update');

        // Annual payment processing
        Route::post('/payments/annual', [App\Http\Controllers\PaymentController::class, 'processAnnualPayment'])
            ->name('payments.annual.store');
        Route::get('/payments/annual-preview', [App\Http\Controllers\PaymentController::class, 'previewAnnualPayment'])
            ->name('payments.annual.preview');

        // Store or update payment (using updateOrCreate)
        Route::post('/payments', [App\Http\Controllers\PaymentController::class, 'store'])
            ->name('payments.store');

        // Update payment
        Route::put('/payments/{payment}', [App\Http\Controllers\PaymentController::class, 'update'])
            ->name('payments.update');

        // Delete payment
        Route::delete('/payments/{payment}', [App\Http\Controllers\PaymentController::class, 'destroy'])
            ->name('payments.destroy');

        // Bulk actions
        Route::post('/payments/bulk-mark-paid', [App\Http\Controllers\PaymentController::class, 'bulkMarkPaid'])
            ->name('payments.bulk.paid');
    });

    // Ledger (cash-book) - Admin & Superuser
    Route::middleware('role:admin,superuser')->prefix('ledger')->name('ledger.')->group(function () {
        Route::get('/', [App\Http\Controllers\LedgerController::class, 'index'])->name('index');
        Route::post('/entries', [App\Http\Controllers\LedgerController::class, 'storeEntry'])->name('entries.store');
        Route::put('/entries/{entry}', [App\Http\Controllers\LedgerController::class, 'updateEntry'])->name('entries.update');
        Route::delete('/entries/{entry}', [App\Http\Controllers\LedgerController::class, 'destroyEntry'])->name('entries.destroy');
        Route::post('/entries/{id}/restore', [App\Http\Controllers\LedgerController::class, 'restoreEntry'])->name('entries.restore');

        Route::get('/categories', [App\Http\Controllers\LedgerController::class, 'categoriesIndex'])->name('categories.index');
        Route::post('/categories', [App\Http\Controllers\LedgerController::class, 'categoriesStore'])->name('categories.store');
        Route::put('/categories/{category}', [App\Http\Controllers\LedgerController::class, 'categoriesUpdate'])->name('categories.update');
        Route::delete('/categories/{category}', [App\Http\Controllers\LedgerController::class, 'categoriesDestroy'])->name('categories.destroy');

        Route::put('/petty-cash', [App\Http\Controllers\LedgerController::class, 'updatePettyCash'])->name('pettyCash.update');
        Route::post('/petty-cash/add', [App\Http\Controllers\LedgerController::class, 'addPettyCash'])->name('pettyCash.add');
        Route::post('/petty-cash/sub', [App\Http\Controllers\LedgerController::class, 'subPettyCash'])->name('pettyCash.sub');
        Route::post('/opening-balances/reset', [App\Http\Controllers\LedgerController::class, 'resetOpeningBalances'])->name('openingBalances.reset');

        Route::get('/import', [App\Http\Controllers\LedgerController::class, 'importForm'])->name('import.form');
        Route::post('/import', [App\Http\Controllers\LedgerController::class, 'importStart'])->name('import.start');
        Route::get('/import/{batch}', [App\Http\Controllers\LedgerController::class, 'importReview'])->name('import.review');
        Route::post('/import/{batch}/commit', [App\Http\Controllers\LedgerController::class, 'importCommit'])->name('import.commit');
        Route::delete('/import/{batch}', [App\Http\Controllers\LedgerController::class, 'importCancel'])->name('import.cancel');
        Route::delete('/import/{batch}/wipe', [App\Http\Controllers\LedgerController::class, 'importWipe'])->name('import.wipe');

        Route::get('/deleted/{year}/{month}', [App\Http\Controllers\LedgerController::class, 'deletedEntries'])->name('deleted');
        Route::get('/export/{year}/{month?}', [App\Http\Controllers\LedgerController::class, 'export'])->name('export');

        Route::get('/reports/annual', [App\Http\Controllers\LedgerReportController::class, 'annual'])->name('reports.annual');
        Route::get('/reports/annual/pdf', [App\Http\Controllers\LedgerReportController::class, 'annualPdf'])->name('reports.annual.pdf');
        Route::get('/reports/annual/excel', [App\Http\Controllers\LedgerReportController::class, 'annualExcel'])->name('reports.annual.excel');
    });

    // Custom payments (per-member amounts, not counted into Ledger; tables are still named notes) - Admin & Superuser
    Route::middleware('role:admin,superuser')->prefix('custom-payments')->name('custom-payments.')->group(function () {
        Route::get('/', [App\Http\Controllers\CustomPaymentController::class, 'index'])->name('index');
        Route::post('/entries', [App\Http\Controllers\CustomPaymentController::class, 'storeEntry'])->name('entries.store');
        Route::put('/entries/{payment}', [App\Http\Controllers\CustomPaymentController::class, 'updateEntry'])->name('entries.update');
        Route::delete('/entries/{payment}', [App\Http\Controllers\CustomPaymentController::class, 'destroyEntry'])->name('entries.destroy');
        Route::post('/entries/{id}/restore', [App\Http\Controllers\CustomPaymentController::class, 'restoreEntry'])->name('entries.restore');

        Route::get('/categories', [App\Http\Controllers\CustomPaymentController::class, 'categoriesIndex'])->name('categories.index');
        Route::post('/categories', [App\Http\Controllers\CustomPaymentController::class, 'categoriesStore'])->name('categories.store');
        Route::put('/categories/{category}', [App\Http\Controllers\CustomPaymentController::class, 'categoriesUpdate'])->name('categories.update');
        Route::delete('/categories/{category}', [App\Http\Controllers\CustomPaymentController::class, 'categoriesDestroy'])->name('categories.destroy');

        Route::get('/deleted', [App\Http\Controllers\CustomPaymentController::class, 'deletedEntries'])->name('deleted');
    });

    // Notes (staff notebook with images and attachments) - Admin & Superuser
    Route::middleware('role:admin,superuser')->prefix('notes')->name('notes.')->group(function () {
        Route::get('/', [App\Http\Controllers\AdminNoteController::class, 'index'])->name('index');
        Route::get('/create', [App\Http\Controllers\AdminNoteController::class, 'create'])->name('create');
        Route::get('/deleted', [App\Http\Controllers\AdminNoteController::class, 'deleted'])->name('deleted');
        Route::post('/', [App\Http\Controllers\AdminNoteController::class, 'store'])->name('store');
        Route::post('/files', [App\Http\Controllers\AdminNoteController::class, 'filesStore'])->name('files.store');
        Route::get('/files/{file}', [App\Http\Controllers\AdminNoteController::class, 'filesShow'])->whereNumber('file')->name('files.show');
        Route::get('/{note}', [App\Http\Controllers\AdminNoteController::class, 'edit'])->whereNumber('note')->name('edit');
        Route::put('/{note}', [App\Http\Controllers\AdminNoteController::class, 'update'])->whereNumber('note')->name('update');
        Route::delete('/{note}', [App\Http\Controllers\AdminNoteController::class, 'destroy'])->whereNumber('note')->name('destroy');
        Route::post('/{id}/restore', [App\Http\Controllers\AdminNoteController::class, 'restore'])->whereNumber('id')->name('restore');
        // Old Custom payments links (v1.0.37 and earlier)
        Route::redirect('/categories', '/custom-payments/categories');
    });

    // Trainings (water & gym plans) - everyone can read, Admin & Superuser manage
    Route::prefix('trainings')->name('trainings.')->group(function () {
        Route::middleware('role:admin,superuser,coach')->group(function () {
            Route::get('/create', [App\Http\Controllers\TrainingController::class, 'create'])->name('create');
            Route::get('/exercises/create', [App\Http\Controllers\ExerciseController::class, 'create'])->name('exercises.create');
            Route::post('/exercises', [App\Http\Controllers\ExerciseController::class, 'store'])->name('exercises.store');
            Route::get('/exercises/{exercise}/edit', [App\Http\Controllers\ExerciseController::class, 'edit'])->whereNumber('exercise')->name('exercises.edit');
            Route::put('/exercises/{exercise}', [App\Http\Controllers\ExerciseController::class, 'update'])->whereNumber('exercise')->name('exercises.update');
            Route::delete('/exercises/{exercise}', [App\Http\Controllers\ExerciseController::class, 'destroy'])->whereNumber('exercise')->name('exercises.destroy');
            Route::get('/import', [App\Http\Controllers\TrainingController::class, 'importPage'])->name('import');
            Route::post('/import/check', [App\Http\Controllers\TrainingController::class, 'importCheck'])->name('import.check');
            Route::post('/import/item', [App\Http\Controllers\TrainingController::class, 'importItem'])->name('import.item');
            Route::post('/import/exercise', [App\Http\Controllers\TrainingController::class, 'importExercise'])->name('import.exercise');
            Route::post('/', [App\Http\Controllers\TrainingController::class, 'store'])->name('store');
            Route::get('/{training}/edit', [App\Http\Controllers\TrainingController::class, 'edit'])->whereNumber('training')->name('edit');
            Route::put('/{training}', [App\Http\Controllers\TrainingController::class, 'update'])->whereNumber('training')->name('update');
            Route::delete('/{training}', [App\Http\Controllers\TrainingController::class, 'destroy'])->whereNumber('training')->name('destroy');
        });
        Route::get('/', [App\Http\Controllers\TrainingController::class, 'index'])->name('index');
        Route::get('/exercises', [App\Http\Controllers\ExerciseController::class, 'index'])->name('exercises.index');
        Route::get('/exercises/{exercise}/image', [App\Http\Controllers\ExerciseController::class, 'image'])->whereNumber('exercise')->name('exercises.image');
        Route::get('/files/{file}', [App\Http\Controllers\TrainingController::class, 'fileShow'])->whereNumber('file')->name('files.show');
        Route::get('/{training}', [App\Http\Controllers\TrainingController::class, 'show'])->whereNumber('training')->name('show');
    });

    // Join requests - Admin & Superuser
    Route::middleware('role:admin,superuser')->prefix('join-requests')->name('join-requests.')->group(function () {
        Route::get('/', [App\Http\Controllers\JoinRequestController::class, 'index'])->name('index');
        Route::patch('/{joinRequest}/status', [App\Http\Controllers\JoinRequestController::class, 'updateStatus'])->name('status');
        Route::post('/{joinRequest}/approve', [App\Http\Controllers\JoinRequestController::class, 'approve'])->name('approve');
        Route::post('/{joinRequest}/email', [App\Http\Controllers\JoinRequestController::class, 'sendEmail'])->name('email');
        Route::delete('/{joinRequest}', [App\Http\Controllers\JoinRequestController::class, 'destroy'])->name('destroy');
    });

    // Settings - Admin & Superuser (profile menu)
    Route::middleware('role:admin,superuser')->prefix('settings')->name('settings.')->group(function () {
        Route::get('/', fn () => Inertia::render('Settings/Index'))->name('index');
        Route::get('/categories', [App\Http\Controllers\MembershipCategoryController::class, 'index'])->name('member-categories.index');
        Route::post('/categories', [App\Http\Controllers\MembershipCategoryController::class, 'store'])->name('member-categories.store');
        Route::put('/categories/{category}', [App\Http\Controllers\MembershipCategoryController::class, 'update'])->name('member-categories.update');
        Route::delete('/categories/{category}', [App\Http\Controllers\MembershipCategoryController::class, 'destroy'])->name('member-categories.destroy');
        Route::get('/member-card', [App\Http\Controllers\MemberCardController::class, 'settings'])->name('member-card');
        Route::post('/member-card', [App\Http\Controllers\MemberCardController::class, 'updateSettings'])->name('member-card.update');
        Route::get('/events', [App\Http\Controllers\EventsSyncController::class, 'settings'])->name('events');
        // Only admins may change the key or club (superusers can view and sync).
        Route::post('/events', [App\Http\Controllers\EventsSyncController::class, 'updateSettings'])->middleware('role:admin')->name('events.update');
        Route::get('/events/sync', [App\Http\Controllers\EventsSyncController::class, 'preview'])->name('events.sync');
        Route::post('/events/sync/pull', [App\Http\Controllers\EventsSyncController::class, 'pull'])->name('events.sync.pull');
        Route::post('/events/sync/push', [App\Http\Controllers\EventsSyncController::class, 'push'])->name('events.sync.push');
        // Payment slip (QR code for membership fees): superusers can view, admins change it.
        Route::get('/payment-slip', [App\Http\Controllers\PaymentSlipController::class, 'settings'])->name('payment-slip');
        Route::post('/payment-slip', [App\Http\Controllers\PaymentSlipController::class, 'updateSettings'])->middleware('role:admin')->name('payment-slip.update');
        // Training schedule: superusers can view, admins change it.
        Route::get('/training-schedule', [App\Http\Controllers\TrainingScheduleController::class, 'index'])->name('training-schedule');
        Route::middleware('role:admin')->controller(App\Http\Controllers\TrainingScheduleController::class)->prefix('training-schedule')->name('training-schedule.')->group(function () {
            Route::post('/periods', 'storePeriod')->name('periods.store');
            Route::put('/periods/{period}', 'updatePeriod')->name('periods.update');
            Route::delete('/periods/{period}', 'destroyPeriod')->name('periods.destroy');
            Route::post('/periods/{period}/slots', 'storeSlot')->name('slots.store');
            Route::put('/slots/{slot}', 'updateSlot')->name('slots.update');
            Route::delete('/slots/{slot}', 'destroySlot')->name('slots.destroy');
        });
        // App settings (database updates / migrations) - admins only.
        Route::get('/app', [App\Http\Controllers\DatabaseUpdatesController::class, 'index'])->middleware('role:admin')->name('app');
        Route::post('/app/database', [App\Http\Controllers\DatabaseUpdatesController::class, 'run'])->middleware('role:admin')->name('app.database');
        // Old link (v1.0.10)
        Route::redirect('/events/edbf-sync', '/settings/events/sync');
    });

    // Tools - Admin & Superuser
    Route::middleware('role:admin,superuser')->prefix('tools')->name('tools.')->group(function () {
        Route::get('/', [App\Http\Controllers\ToolsController::class, 'index'])->name('index');
        Route::put('/coefs', [App\Http\Controllers\ToolsController::class, 'updateCoefs'])->name('coefs.update');
    });

    // Test email sender - Admin only (verify SMTP config)
    Route::get('/test-email', function () {
        if (auth()->user()->role_id !== 1) {
            abort(403, 'Only admin can send test emails');
        }

        $to = request('to', auth()->user()->email);

        $config = [
            'MAIL_MAILER' => config('mail.default'),
            'MAIL_HOST' => config('mail.mailers.smtp.host'),
            'MAIL_PORT' => config('mail.mailers.smtp.port'),
            'MAIL_ENCRYPTION' => config('mail.mailers.smtp.scheme') ?? config('mail.mailers.smtp.encryption'),
            'MAIL_FROM_ADDRESS' => config('mail.from.address'),
            'MAIL_FROM_NAME' => config('mail.from.name'),
        ];
        $configHtml = '';
        foreach ($config as $k => $v) {
            $configHtml .= '<li><strong>' . $k . ':</strong> ' . htmlspecialchars((string) ($v ?? '(not set)')) . '</li>';
        }

        try {
            \Illuminate\Support\Facades\Mail::to($to)->send(
                new \App\Mail\JoinRequestMessage(
                    'Test email from ' . env('CLUB_NAME', config('app.name')),
                    "This is a test email to confirm the mail configuration is working.\n\nIf you received this, sending works correctly."
                )
            );

            return response(
                '<h2 style="color:green">✓ Test email sent to ' . htmlspecialchars($to) . '</h2>'
                . '<p>Check the inbox (and spam folder). Current config:</p><ul>' . $configHtml . '</ul>'
                . '<p><a href="/join-requests">Back to Join Requests</a></p>'
            );
        } catch (\Throwable $e) {
            return response(
                '<h2 style="color:red">✗ Failed to send test email to ' . htmlspecialchars($to) . '</h2>'
                . '<p><strong>Error:</strong></p><pre style="white-space:pre-wrap">' . htmlspecialchars($e->getMessage()) . '</pre>'
                . '<p>Current config:</p><ul>' . $configHtml . '</ul>'
                . '<p>Fix the MAIL_* values in the server .env, then clear the config cache on the server and retry.</p>',
                500
            );
        }
    })->middleware('role:admin');

    // Test push sender - Admin only (verify OneSignal config). Sends to all
    // staff subscribers (staff=1 tag). Template for future push triggers.
    Route::get('/test-push', function () {
        if (auth()->user()->role_id !== 1) {
            abort(403, 'Only admin can send test push notifications');
        }

        $configured = \App\Services\OneSignalPush::isConfigured();
        $appId = config('services.onesignal.app_id');
        $configHtml = '<li><strong>ONESIGNAL_APP_ID:</strong> ' . htmlspecialchars($appId ? $appId : '(not set)') . '</li>'
            . '<li><strong>ONESIGNAL_REST_API_KEY:</strong> ' . (config('services.onesignal.rest_api_key') ? 'set' : '(not set)') . '</li>';

        if (! $configured) {
            return response(
                '<h2 style="color:red">✗ OneSignal is not configured</h2>'
                . '<p>Set the values in the server .env, then clear the config cache on the server and retry.</p>'
                . '<ul>' . $configHtml . '</ul>',
                500
            );
        }

        $ok = (new \App\Services\OneSignalPush)->toTag(
            'staff',
            '1',
            'Test push from ' . env('CLUB_NAME', config('app.name')),
            'If you see this, web push is working.',
            url('/join-requests')
        );

        if ($ok) {
            return response(
                '<h2 style="color:green">✓ Test push accepted by OneSignal</h2>'
                . '<p>Any subscribed staff device should receive it shortly. Config:</p><ul>' . $configHtml . '</ul>'
                . '<p><a href="/join-requests">Back to Join Requests</a></p>'
            );
        }

        return response(
            '<h2 style="color:red">✗ OneSignal rejected the request</h2>'
            . '<p>Check the Laravel log for details. Config:</p><ul>' . $configHtml . '</ul>',
            500
        );
    })->middleware('role:admin');

    // Registration date sync - Admin only. If a member's earliest paid month is
    // before their registration_date, move registration_date to the 1st of that
    // month. Never moves a date later. Preview by default; ?apply=1 writes.
    Route::get('/sync-registration-dates', function (\Illuminate\Http\Request $request) {
        $apply = $request->boolean('apply');

        $earliest = \Illuminate\Support\Facades\DB::table('membership_payments')
            ->where(function ($q) {
                $q->where('payment_status', 'paid')->orWhere('paid_amount', '>', 0);
            })
            ->select('member_id', \Illuminate\Support\Facades\DB::raw('MIN(payment_year * 100 + payment_month) as ym'))
            ->groupBy('member_id')
            ->pluck('ym', 'member_id');

        $rows = '';
        $changed = 0;
        foreach (\App\Models\Member::orderBy('name')->get() as $member) {
            $current = $member->registration_date ? $member->registration_date->format('Y-m-d') : null;
            $ym = $earliest[$member->id] ?? null;
            $target = $ym ? sprintf('%04d-%02d-01', intdiv((int) $ym, 100), (int) $ym % 100) : null;
            // Only move the date earlier, and only if the paid month is before the
            // registration month (same month = leave the existing day as is).
            $differs = $target && (!$current || $target < substr($current, 0, 7) . '-01');

            if ($differs) {
                $changed++;
                if ($apply) {
                    \Illuminate\Support\Facades\DB::table('members')
                        ->where('id', $member->id)
                        ->update(['registration_date' => $target]);
                }
            }

            $rows .= '<tr' . ($differs ? ' style="background:#fff7d6"' : '') . '>'
                . '<td>' . e($member->name) . '</td>'
                . '<td>' . ($current ?? '—') . '</td>'
                . '<td>' . ($target ?? 'no paid month') . '</td>'
                . '<td>' . ($differs ? ($apply ? 'updated' : 'will update') : '') . '</td></tr>';
        }

        $header = $apply
            ? "<h2>Updated {$changed} member(s)</h2>"
            : "<h2>Preview: {$changed} member(s) will change</h2><p><a href=\"/sync-registration-dates?apply=1\">Apply changes</a></p>";

        return response($header
            . '<table border="1" cellpadding="4" style="border-collapse:collapse;font-family:sans-serif;font-size:14px">'
            . '<tr><th>Member</th><th>Current registration</th><th>Earliest paid month</th><th></th></tr>'
            . $rows . '</table>');
    })->middleware('role:admin');

    // Deactivation date sync - Admin only. For inactive members without a
    // deactivation_date, set it to the last day of their latest paid month.
    // Members with no paid month are left empty. Preview by default; ?apply=1 writes.
    Route::get('/sync-deactivation-dates', function (\Illuminate\Http\Request $request) {
        $apply = $request->boolean('apply');

        $latest = \Illuminate\Support\Facades\DB::table('membership_payments')
            ->where(function ($q) {
                $q->where('payment_status', 'paid')->orWhere('paid_amount', '>', 0);
            })
            ->select('member_id', \Illuminate\Support\Facades\DB::raw('MAX(payment_year * 100 + payment_month) as ym'))
            ->groupBy('member_id')
            ->pluck('ym', 'member_id');

        $rows = '';
        $changed = 0;
        foreach (\App\Models\Member::where('is_active', false)->orderBy('name')->get() as $member) {
            $current = $member->deactivation_date ? $member->deactivation_date->format('Y-m-d') : null;
            $ym = $latest[$member->id] ?? null;
            $target = $ym
                ? date('Y-m-t', strtotime(sprintf('%04d-%02d-01', intdiv((int) $ym, 100), (int) $ym % 100)))
                : null;
            $willSet = $target && !$current;

            if ($willSet) {
                $changed++;
                if ($apply) {
                    \Illuminate\Support\Facades\DB::table('members')
                        ->where('id', $member->id)
                        ->update(['deactivation_date' => $target]);
                }
            }

            $rows .= '<tr' . ($willSet ? ' style="background:#fff7d6"' : '') . '>'
                . '<td>' . e($member->name) . '</td>'
                . '<td>' . ($current ?? '—') . '</td>'
                . '<td>' . ($target ?? 'no paid month') . '</td>'
                . '<td>' . ($willSet ? ($apply ? 'updated' : 'will set') : '') . '</td></tr>';
        }

        $header = $apply
            ? "<h2>Updated {$changed} inactive member(s)</h2>"
            : "<h2>Preview: {$changed} inactive member(s) will get a deactivation date</h2><p><a href=\"/sync-deactivation-dates?apply=1\">Apply changes</a></p>";

        return response($header
            . '<table border="1" cellpadding="4" style="border-collapse:collapse;font-family:sans-serif;font-size:14px">'
            . '<tr><th>Inactive member</th><th>Current deactivation</th><th>End of last paid month</th><th></th></tr>'
            . $rows . '</table>');
    })->middleware('role:admin');
});