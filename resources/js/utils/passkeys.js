import { __ } from '../i18n';

// Passkeys (WebAuthn) in the browser. The server sends and receives binary values as base64url.

const toBuffer = (base64url) => {
    const binary = atob(base64url.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(binary, (c) => c.charCodeAt(0));
};

const toBase64url = (buffer) => {
    let binary = '';
    new Uint8Array(buffer).forEach((b) => { binary += String.fromCharCode(b); });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export const passkeysSupported = () => !!(window.PublicKeyCredential && navigator.credentials?.create && navigator.credentials?.get);

// Does this device itself have Face ID, a fingerprint reader or a PIN to use for passkeys?
export const deviceHasPasskeys = async () => {
    if (!passkeysSupported()) return false;
    try {
        return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
        return false;
    }
};

// Signs in and returns the address to open next.
export async function signInWithPasskey(remember) {
    const { data: options } = await window.axios.post('/passkeys/login/options');
    if (!options?.challenge) return '/'; // already signed in (e.g. in another tab)

    const credential = await navigator.credentials.get({
        publicKey: { ...options, challenge: toBuffer(options.challenge) },
    });
    const { data } = await window.axios.post('/passkeys/login', {
        id: toBase64url(credential.rawId),
        clientDataJSON: toBase64url(credential.response.clientDataJSON),
        authenticatorData: toBase64url(credential.response.authenticatorData),
        signature: toBase64url(credential.response.signature),
        userHandle: credential.response.userHandle ? toBase64url(credential.response.userHandle) : null,
        remember,
    });
    return data?.redirect || '/';
}

// Adds a passkey for the signed-in user. The password is needed when they signed in a while ago.
export async function addPasskey(password) {
    const { data: options } = await window.axios.post('/passkeys/options', password ? { password } : {});
    const credential = await navigator.credentials.create({
        publicKey: {
            ...options,
            challenge: toBuffer(options.challenge),
            user: { ...options.user, id: toBuffer(options.user.id) },
            excludeCredentials: options.excludeCredentials.map((c) => ({ ...c, id: toBuffer(c.id) })),
        },
    });
    await window.axios.post('/passkeys', {
        clientDataJSON: toBase64url(credential.response.clientDataJSON),
        attestationObject: toBase64url(credential.response.attestationObject),
    });
}

export const passwordRequired = (error) => error?.response?.status === 423;
// The user closed the phone's dialog, it timed out, or there is no passkey for this site.
export const wasCancelled = (error) => error?.name === 'NotAllowedError' || error?.name === 'AbortError';

export function passkeyError(error) {
    if (error?.name === 'InvalidStateError') return __('This device already has a passkey for your account.');
    const status = error?.response?.status;
    if (status === 419) return __('This page has expired. Reload it and try again.');
    if (status === 429) return __('Too many attempts. Wait a minute and try again.');
    const errors = error?.response?.data?.errors;
    if (errors) return Object.values(errors).flat()[0];
    if (status === 403 && error.response.data?.message) return error.response.data.message;
    return __('Something went wrong. Please try again.');
}
