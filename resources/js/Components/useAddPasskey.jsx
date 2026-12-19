import { useState } from 'react';
import { addPasskey, passkeyError, passwordRequired, wasCancelled } from '../utils/passkeys';
import { __ } from '../i18n';

// Adding a passkey, shared by My Profile and the prompt on Home. Asks for the password when the
// server wants it (signed in a while ago).
export default function useAddPasskey(onAdded) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const [askPassword, setAskPassword] = useState(false);
    const [password, setPassword] = useState('');

    const add = async (e) => {
        e?.preventDefault();
        setBusy(true);
        setError(null);
        try {
            await addPasskey(askPassword ? password : null);
            setAskPassword(false);
            setPassword('');
            onAdded();
        } catch (err) {
            if (passwordRequired(err)) setAskPassword(true);
            else if (!wasCancelled(err)) setError(passkeyError(err));
        } finally {
            setBusy(false);
        }
    };

    const form = (
        <form onSubmit={add} className="mt-3">
            {askPassword && (
                <label className="mb-3 block max-w-xs text-sm text-gray-700">
                    {__('Enter your password to continue')}
                    <input
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        autoFocus
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                    />
                </label>
            )}
            {error && <p role="alert" className="mb-3 text-sm text-red-600">{error}</p>}
            <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
                {busy ? __('Waiting…') : askPassword ? __('Continue') : __('Add passkey')}
            </button>
        </form>
    );

    return form;
}
