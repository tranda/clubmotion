import { router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import Layout from '../../Components/Layout';
import { __, __x, __n, dateLocale } from '../../i18n';

const STATUS_STYLES = {
    pending:    'bg-yellow-100 text-yellow-800',
    processing: 'bg-blue-100 text-blue-800',
    approved:   'bg-green-100 text-green-800',
    rejected:   'bg-red-100 text-red-700',
};

const STATUS_LABELS = {
    pending:    __('Pending'),
    processing: __('Processing'),
    approved:   __('Approved'),
    rejected:   __('Rejected'),
};

function StatusBadge({ status }) {
    const style = STATUS_STYLES[status] || 'bg-gray-100 text-gray-700';
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${style}`}>
            {STATUS_LABELS[status] || status}
        </span>
    );
}

function formatDate(value) {
    if (!value) return '—';
    try {
        return new Date(value).toLocaleDateString(dateLocale, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
        return value;
    }
}

export default function JoinRequestsIndex({ requests, filter, counts }) {
    const { flash } = usePage().props;
    const [emailFor, setEmailFor] = useState(null); // request object we're emailing
    const [emailData, setEmailData] = useState({ subject: '', body: '' });
    const [modalMode, setModalMode] = useState('email'); // 'email' | 'reject' | 'approve'
    const [busyId, setBusyId] = useState(null);

    const changeFilter = (value) => {
        router.get('/join-requests', { status: value }, { preserveState: true, preserveScroll: true });
    };

    const setStatus = (req, status) => {
        if (status === 'rejected' && !confirm(__('Reject the request from :name?', { name: req.name }))) return;
        setBusyId(req.id);
        router.patch(`/join-requests/${req.id}/status`, { status }, {
            preserveScroll: true,
            onFinish: () => setBusyId(null),
        });
    };

    const approveWithoutEmail = () => {
        const req = emailFor;
        closeModal();
        setBusyId(req.id);
        router.post(`/join-requests/${req.id}/approve`, {}, {
            preserveScroll: true,
            onFinish: () => setBusyId(null),
        });
    };

    const destroy = (req) => {
        if (!confirm(__('Delete the request from :name? This cannot be undone.', { name: req.name }))) return;
        setBusyId(req.id);
        router.delete(`/join-requests/${req.id}`, {
            preserveScroll: true,
            onFinish: () => setBusyId(null),
        });
    };

    const openEmail = (req) => {
        setModalMode('email');
        setEmailFor(req);
        setEmailData({
            subject: __('Your request to join'),
            body: `${__('Hi :name,', { name: req.name })}\n\n`,
        });
    };

    const openReject = (req) => {
        setModalMode('reject');
        setEmailFor(req);
        setEmailData({
            subject: __('Regarding your request to join'),
            body: [
                __('Hi :name,', { name: req.name }),
                __('Thank you for your interest in joining us. After reviewing your request, we\'re unable to offer you a place at this time.'),
                __('We wish you all the best.'),
                `${__('Kind regards,')}\n${__('The team')}`,
            ].join('\n\n'),
        });
    };

    const openApprove = (req) => {
        setModalMode('approve');
        setEmailFor(req);
        const loginUrl = `${window.location.origin}/login`;
        setEmailData({
            subject: __('Welcome — your membership is approved'),
            body: [
                __('Hi :name,', { name: req.name }),
                __('Great news — your membership has been approved!'),
                __('To access your account, go to :url and sign in with this email address (:email). The first time you sign in, choose a password and your account will be activated.', { url: loginUrl, email: req.email }),
                `${__('See you soon,')}\n${__('The team')}`,
            ].join('\n\n'),
        });
    };

    const closeModal = () => {
        setEmailFor(null);
        setModalMode('email');
    };

    const sendEmail = (e) => {
        e.preventDefault();
        if (modalMode === 'approve') {
            router.post(`/join-requests/${emailFor.id}/approve`, { ...emailData }, {
                preserveScroll: true,
                onSuccess: closeModal,
            });
            return;
        }
        router.post(`/join-requests/${emailFor.id}/email`, {
            ...emailData,
            set_status: modalMode === 'reject' ? 'rejected' : '',
        }, {
            preserveScroll: true,
            onSuccess: closeModal,
        });
    };

    // Reject without sending an email (fallback from the reject dialog).
    const rejectWithoutEmail = () => {
        const req = emailFor;
        closeModal();
        setBusyId(req.id);
        router.patch(`/join-requests/${req.id}/status`, { status: 'rejected' }, {
            preserveScroll: true,
            onFinish: () => setBusyId(null),
        });
    };

    const FILTERS = [
        { key: 'open', label: `${__('Open [requests]')} (${counts.pending + counts.processing})` },
        { key: 'pending', label: `${STATUS_LABELS.pending} (${counts.pending})` },
        { key: 'processing', label: `${STATUS_LABELS.processing} (${counts.processing})` },
        { key: 'approved', label: `${STATUS_LABELS.approved} (${counts.approved})` },
        { key: 'rejected', label: `${STATUS_LABELS.rejected} (${counts.rejected})` },
        { key: 'all', label: __('All') },
    ];

    return (
        <Layout>
            <div className="max-w-5xl mx-auto px-4 py-6">
                <div className="flex items-center justify-between mb-4">
                    <h1 className="text-2xl font-bold text-gray-800">{__('Join Requests')}</h1>
                </div>

                {flash?.success && (
                    <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-800 rounded-lg text-sm">
                        {flash.success}
                    </div>
                )}
                {flash?.error && (
                    <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
                        {flash.error}
                    </div>
                )}

                {/* Filters */}
                <div className="flex flex-wrap gap-2 mb-5">
                    {FILTERS.map((f) => (
                        <button
                            key={f.key}
                            onClick={() => changeFilter(f.key)}
                            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                                filter === f.key
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                {/* List */}
                {requests.length === 0 ? (
                    <div className="bg-white rounded-xl shadow p-8 text-center text-gray-500">
                        {__('No requests here.')}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {requests.map((req) => (
                            <div key={req.id} className="bg-white rounded-xl shadow p-5">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-lg font-semibold text-gray-800">{req.name}</h3>
                                            <StatusBadge status={req.status} />
                                        </div>
                                        <a href={`mailto:${req.email}`} className="text-blue-600 hover:underline text-sm">
                                            {req.email}
                                        </a>
                                        <div className="text-sm text-gray-500 mt-1">
                                            {req.date_of_birth && <span>{__('Born :date', { date: formatDate(req.date_of_birth) })} · </span>}
                                            {__('Requested :date', { date: formatDate(req.created_at) })}
                                        </div>
                                    </div>
                                    {req.member_id && (
                                        <a
                                            href={`/members/${req.member_id}`}
                                            className="text-sm text-green-700 bg-green-50 px-3 py-1 rounded-full hover:bg-green-100"
                                        >
                                            {__('View member →')}
                                        </a>
                                    )}
                                </div>

                                {req.message && (
                                    <p className="mt-3 text-sm text-gray-700 bg-gray-50 rounded-lg p-3 whitespace-pre-line">
                                        {req.message}
                                    </p>
                                )}

                                {req.resolved_at && (
                                    <p className="mt-2 text-xs text-gray-400">
                                        {__('Resolved :date', { date: formatDate(req.resolved_at) })}
                                        {req.resolver ? ` · ${req.resolver.name}` : ''}
                                    </p>
                                )}

                                {req.emails_sent > 0 && (
                                    <p className="mt-1 text-xs text-gray-400">
                                        ✉ {__n('Emailed :count time, last :date|Emailed :count times, last :date', req.emails_sent, { date: formatDate(req.last_emailed_at) })}
                                        {req.last_email_subject ? ` — "${req.last_email_subject}"` : ''}
                                    </p>
                                )}

                                {/* Actions */}
                                <div className="mt-4 flex flex-wrap gap-2">
                                    {!req.member_id && req.status !== 'rejected' && (
                                        <button
                                            onClick={() => openApprove(req)}
                                            disabled={busyId === req.id}
                                            className="px-3 py-1.5 text-sm font-medium rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
                                        >
                                            {__('Create account')}
                                        </button>
                                    )}
                                    {req.status !== 'processing' && req.status !== 'approved' && req.status !== 'rejected' && (
                                        <button
                                            onClick={() => setStatus(req, 'processing')}
                                            disabled={busyId === req.id}
                                            className="px-3 py-1.5 text-sm font-medium rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                                        >
                                            {__('Mark processing')}
                                        </button>
                                    )}
                                    {req.status !== 'rejected' && !req.member_id && (
                                        <button
                                            onClick={() => openReject(req)}
                                            disabled={busyId === req.id}
                                            className="px-3 py-1.5 text-sm font-medium rounded-lg bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-50"
                                        >
                                            {__('Reject')}
                                        </button>
                                    )}
                                    {req.status === 'rejected' && (
                                        <button
                                            onClick={() => setStatus(req, 'pending')}
                                            disabled={busyId === req.id}
                                            className="px-3 py-1.5 text-sm font-medium rounded-lg bg-yellow-50 text-yellow-700 hover:bg-yellow-100 disabled:opacity-50"
                                        >
                                            {__('Reopen')}
                                        </button>
                                    )}
                                    <button
                                        onClick={() => openEmail(req)}
                                        className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
                                    >
                                        {__('Email')}
                                    </button>
                                    <button
                                        onClick={() => destroy(req)}
                                        disabled={busyId === req.id}
                                        className="px-3 py-1.5 text-sm font-medium rounded-lg text-gray-400 hover:text-red-600 ml-auto disabled:opacity-50"
                                    >
                                        {__('Delete')}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Email modal */}
            {emailFor && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                    onClick={closeModal}
                >
                    <div
                        className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-lg font-semibold text-gray-800 mb-1">
                            {modalMode === 'reject'
                                ? __('Reject & notify :name', { name: emailFor.name })
                                : modalMode === 'approve'
                                    ? __('Approve & welcome :name', { name: emailFor.name })
                                    : __('Email :name', { name: emailFor.name })}
                        </h3>
                        {modalMode === 'reject' && (
                            <p className="text-sm text-gray-500 mb-1">
                                {__x('This will :action and email the applicant. Edit the message below.', { action: <span className="font-medium text-red-600">{__('reject the request')}</span> })}
                            </p>
                        )}
                        {modalMode === 'approve' && (
                            <p className="text-sm text-gray-500 mb-1">
                                {__x('This will :action and email a welcome message. Edit the message below.', { action: <span className="font-medium text-green-700">{__('create a member account')}</span> })}
                            </p>
                        )}
                        <p className="text-sm text-gray-500 mb-1">{__('To: :email', { email: emailFor.email })}</p>
                        {emailFor.emails_sent > 0 && (
                            <p className="text-xs text-gray-400 mb-4">
                                {__n('Already emailed :count time, last :date.|Already emailed :count times, last :date.', emailFor.emails_sent, { date: formatDate(emailFor.last_emailed_at) })}
                            </p>
                        )}
                        {!emailFor.emails_sent && <div className="mb-4" />}
                        <form onSubmit={sendEmail} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">{__('Subject')}</label>
                                <input
                                    type="text"
                                    value={emailData.subject}
                                    onChange={(e) => setEmailData({ ...emailData, subject: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">{__('Message')}</label>
                                <textarea
                                    rows={7}
                                    value={emailData.body}
                                    onChange={(e) => setEmailData({ ...emailData, body: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                            </div>
                            <div className="flex flex-wrap justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-4 py-2 text-sm font-medium rounded-lg text-gray-600 hover:bg-gray-100"
                                >
                                    {__('Cancel')}
                                </button>
                                {modalMode === 'reject' && (
                                    <button
                                        type="button"
                                        onClick={rejectWithoutEmail}
                                        className="px-4 py-2 text-sm font-medium rounded-lg text-red-700 hover:bg-red-50 mr-auto"
                                    >
                                        {__('Reject without email')}
                                    </button>
                                )}
                                {modalMode === 'approve' && (
                                    <button
                                        type="button"
                                        onClick={approveWithoutEmail}
                                        className="px-4 py-2 text-sm font-medium rounded-lg text-green-700 hover:bg-green-50 mr-auto"
                                    >
                                        {__('Create without email')}
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    className={`px-4 py-2 text-sm font-medium rounded-lg text-white ${
                                        modalMode === 'reject'
                                            ? 'bg-red-600 hover:bg-red-700'
                                            : modalMode === 'approve'
                                                ? 'bg-green-600 hover:bg-green-700'
                                                : 'bg-blue-600 hover:bg-blue-700'
                                    }`}
                                >
                                    {modalMode === 'reject'
                                        ? __('Reject & send email')
                                        : modalMode === 'approve'
                                            ? __('Create account & send email')
                                            : __('Send email')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </Layout>
    );
}
