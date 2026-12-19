import { useForm } from '@inertiajs/react';
import MemberSelect from './MemberSelect';
import { Modal, METHOD_LABELS, formatMoney, inputClass, todayIso } from './format';
import { __ } from '../../i18n';

// Add a payment for a participant, or edit an existing one (`payment`).
// `payer` ({ slot, name, label, amount }) = paid by one of the participant's
// additional people placed in another room; it still counts towards this fee.
export default function PaymentModal({ competition, participant, payment = null, payer = null, namesEnabled = false, members = [], paymentMethods, onClose }) {
    const remaining = participant.remaining_amount > 0 ? participant.remaining_amount : 0;
    const defaultAmount = payer?.amount > 0 ? Math.min(payer.amount, remaining || payer.amount) : remaining;
    const slot = payment ? payment.party_slot : payer?.slot;
    const slotLabel = payer?.label
        || (slot && (participant.units || []).find((u) => u.slot === slot)?.label)
        || '';
    const { data, setData, post, put, processing, errors } = useForm({
        amount: payment?.amount ?? (defaultAmount > 0 ? defaultAmount : ''),
        paid_at: payment?.paid_at || todayIso(),
        currency: payment?.currency || competition.currency,
        currency_amount: payment?.currency_amount ?? '',
        payment_method: payment?.payment_method || 'cash',
        note: payment?.note || '',
        post_to_ledger: payment?.post_to_ledger ?? false,
        paid_by_member_id: payment?.paid_by_member_id ?? null,
        // Typed payer (not a member), e.g. the guest themself.
        paid_by: payment ? (payment.paid_by_member_id ? '' : (payment.paid_by || '')) : (payer?.name || ''),
        party_slot: slot || null,
    });

    const submit = (e) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => onClose() };
        if (payment) {
            put(`/payments/competition-fees/payments/${payment.id}`, options);
        } else {
            post(`/payments/competition-fees/participants/${participant.id}/payments`, options);
        }
    };

    return (
        <Modal title={payment ? __('Edit Payment') : __('Add Competition Payment')} onClose={onClose}>
            <form onSubmit={submit} className="space-y-4">
                <div className="text-sm space-y-1">
                    <div><span className="text-gray-500">{__('Member:')}</span> <span className="font-medium">{participant.member.name}</span></div>
                    <div><span className="text-gray-500">{__('Competition:')}</span> <span className="font-medium">{competition.name}</span></div>
                    {slotLabel && <div><span className="text-gray-500">{__('For:')}</span> <span className="font-medium">{slotLabel}</span></div>}
                    <div><span className="text-gray-500">{__('Remaining:')}</span> {formatMoney(participant.remaining_amount, competition.currency)}</div>
                    {payer?.amount > 0 && <div><span className="text-gray-500">{__('Their accommodation:')}</span> {formatMoney(payer.amount, competition.currency)}</div>}
                </div>
                <div className="grid grid-cols-3 gap-3">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{__('Currency')}</label>
                        <select value={data.currency} onChange={(e) => setData('currency', e.target.value)} className={inputClass}>
                            {['EUR', 'RSD'].map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                    {data.currency !== competition.currency ? (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">{__('Paid (:currency)', { currency: data.currency })}</label>
                                <input type="number" min="0.01" step="0.01" required value={data.currency_amount} onChange={(e) => setData('currency_amount', e.target.value)} className={inputClass} />
                                {errors.currency_amount && <p className="mt-1 text-sm text-red-600">{errors.currency_amount}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">{__('Counts as (:currency)', { currency: competition.currency })}</label>
                                <input type="number" min="0.01" step="0.01" required value={data.amount} onChange={(e) => setData('amount', e.target.value)} className={inputClass} />
                                {errors.amount && <p className="mt-1 text-sm text-red-600">{errors.amount}</p>}
                            </div>
                        </>
                    ) : (
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">{__('Amount (:currency)', { currency: competition.currency })}</label>
                            <input type="number" min="0.01" step="0.01" required value={data.amount} onChange={(e) => setData('amount', e.target.value)} className={inputClass} />
                            {errors.amount && <p className="mt-1 text-sm text-red-600">{errors.amount}</p>}
                        </div>
                    )}
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{__('Date')}</label>
                    <input type="date" required value={data.paid_at} onChange={(e) => setData('paid_at', e.target.value)} className={inputClass} />
                    {errors.paid_at && <p className="mt-1 text-sm text-red-600">{errors.paid_at}</p>}
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{__('Payment method')}</label>
                    <select value={data.payment_method} onChange={(e) => setData('payment_method', e.target.value)} className={inputClass}>
                        {paymentMethods.map((m) => <option key={m} value={m}>{METHOD_LABELS[m]}</option>)}
                    </select>
                    <label className="mt-2 flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={data.post_to_ledger} onChange={(e) => setData('post_to_ledger', e.target.checked)} />
                        {__('Post to Ledger (paid into the club\'s cash or account)')}
                    </label>
                    <p className="mt-1 text-xs text-gray-500">
                        {!data.post_to_ledger || data.payment_method === 'other'
                            ? __('Not posted to the Ledger.')
                            : data.payment_method === 'cash'
                                ? __('Posted to the Ledger (cash, :currency).', { currency: data.currency })
                                : __('Posted to the Ledger (bank, :currency).', { currency: data.currency })}
                    </p>
                </div>
                {namesEnabled && (
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{__('Paid by')}</label>
                        <MemberSelect
                            members={members.filter((m) => m.id !== participant.member.id)}
                            value={data.paid_by_member_id}
                            onChange={(id) => setData('paid_by_member_id', id)}
                            text={data.paid_by}
                            onText={(t) => setData('paid_by', t)}
                            placeholder={__(':name (themself)', { name: participant.member.name })}
                        />
                        <p className="mt-1 text-xs text-gray-500">{__('Counts towards :name\'s fee either way.', { name: participant.member.name.split(' ')[0] })}</p>
                        {errors.paid_by_member_id && <p className="mt-1 text-sm text-red-600">{errors.paid_by_member_id}</p>}
                    </div>
                )}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{__('Note')}</label>
                    <input type="text" maxLength="255" value={data.note} onChange={(e) => setData('note', e.target.value)} className={inputClass} />
                </div>
                <div className="flex gap-3 pt-2">
                    <button type="submit" disabled={processing} className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-400">
                        {payment ? __('Save') : __('Add Payment')}
                    </button>
                    <button type="button" onClick={onClose} className="flex-1 bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300">
                        {__('Cancel')}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
