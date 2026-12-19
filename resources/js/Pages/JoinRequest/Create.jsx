import { useForm, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import BirthDateSelect from '../../Components/BirthDateSelect';
import LanguageSwitch from '../../Components/LanguageSwitch';
import { __ } from '../../i18n';

export default function JoinRequestCreate({ clubName }) {
    const { flash } = usePage().props;
    const [submitted, setSubmitted] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        date_of_birth: '',
        message: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post('/join', {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setSubmitted(true);
            },
        });
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full">
                {/* Logo/Title */}
                <div className="text-center mb-8">
                    <img src="/images/logo.png" alt={clubName || 'ClubMotion'} className="h-40 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-gray-800">{__('Join :club', { club: clubName || __('our club') })}</h1>
                    {!submitted && (
                        <p className="text-gray-600 mt-1">{__('Fill in the form and we\'ll be in touch shortly.')}</p>
                    )}
                </div>

                {submitted ? (
                    /* Confirmation screen */
                    <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
                        <div className="mx-auto mb-4 flex items-center justify-center h-14 w-14 rounded-full bg-green-100">
                            <svg className="w-7 h-7 text-green-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                <path d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <h2 className="text-xl font-semibold text-gray-800 mb-2">{__('Request received')}</h2>
                        <p className="text-gray-600 text-sm leading-relaxed">
                            {flash?.success || __('Thank you! We\'ve received your request and will be in touch shortly.')}
                        </p>
                        <Link
                            href="/"
                            className="mt-6 inline-block w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
                        >
                            {__('Go to Sign in')}
                        </Link>
                        <button
                            type="button"
                            onClick={() => setSubmitted(false)}
                            className="mt-3 text-sm text-blue-600 hover:text-blue-800 font-medium"
                        >
                            {__('Submit another request')}
                        </button>
                    </div>
                ) : (
                <div className="bg-white rounded-2xl shadow-xl p-8">
                    {flash?.error && (
                        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
                            {flash.error}
                        </div>
                    )}

                    <form onSubmit={submit} className="space-y-5">
                        {/* Name */}
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                                {__('Full name')} <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="name"
                                type="text"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                                placeholder={__('Jane Doe')}
                                required
                                autoFocus
                            />
                            {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
                        </div>

                        {/* Email */}
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                                {__('Email address')} <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="email"
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                                placeholder="you@example.com"
                                required
                            />
                            <p className="mt-1 text-xs text-gray-400">{__('You\'ll use this to sign in once your membership is set up.')}</p>
                            {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
                        </div>

                        {/* Date of birth */}
                        <div>
                            <label htmlFor="date_of_birth" className="block text-sm font-medium text-gray-700 mb-2">
                                {__('Date of birth')}
                            </label>
                            <BirthDateSelect
                                id="date_of_birth"
                                value={data.date_of_birth}
                                onChange={(v) => setData('date_of_birth', v)}
                                className="w-full px-2 py-3 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                            />
                            {errors.date_of_birth && <p className="mt-1 text-sm text-red-600">{errors.date_of_birth}</p>}
                        </div>

                        {/* Message */}
                        <div>
                            <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-2">
                                {__('Message')} <span className="text-gray-400 font-normal">{__('(optional)')}</span>
                            </label>
                            <textarea
                                id="message"
                                rows={4}
                                value={data.message}
                                onChange={(e) => setData('message', e.target.value)}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                                placeholder={__('Tell us a bit about why you\'d like to join, or any questions you have.')}
                            />
                            {errors.message && <p className="mt-1 text-sm text-red-600">{errors.message}</p>}
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors shadow-lg hover:shadow-xl disabled:bg-gray-400 disabled:cursor-not-allowed"
                        >
                            {processing ? __('Sending...') : __('Send request')}
                        </button>
                    </form>

                    <div className="mt-6 text-center">
                        <Link href="/" className="text-sm text-blue-600 hover:text-blue-800 font-medium">
                            {__('Go to Sign in')}
                        </Link>
                    </div>
                </div>
                )}

                <LanguageSwitch className="mt-6" />
            </div>
        </div>
    );
}
