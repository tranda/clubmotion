import { router } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import { __, numberLocale } from '../../i18n';

export default function MemberHistory({ member, year, payments, availableYears }) {
    const monthNames = {
        1: __('January'), 2: __('February'), 3: __('March'), 4: __('April'),
        5: __('May'), 6: __('June'), 7: __('July'), 8: __('August'),
        9: __('September'), 10: __('October'), 11: __('November'), 12: __('December')
    };

    const getStatusBadge = (status) => {
        // Months without a recorded status show a dash, not an empty badge.
        if (!status) return <span className="text-gray-400">−</span>;

        const styles = {
            paid: 'bg-green-100 text-green-800',
            pending: 'bg-yellow-100 text-yellow-800',
            overdue: 'bg-red-100 text-red-800',
            exempt: 'bg-gray-100 text-gray-800',
        };

        const labels = {
            paid: __('✓ Paid'),
            pending: __('○ Pending'),
            overdue: __('! Overdue'),
            exempt: __('− Exempt'),
        };

        return (
            <span className={`px-2 py-1 rounded text-sm font-medium ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
                {labels[status] || status}
            </span>
        );
    };

    const totalPaid = payments.filter(p => p.payment_status === 'paid')
        .reduce((sum, p) => sum + parseFloat(p.paid_amount || 0), 0);

    return (
        <Layout>
            <div className="py-4 max-w-6xl mx-auto">
                <h1 className="text-2xl font-bold text-gray-800 mb-6">
                    {__('Payment History - :name', { name: member.name })}
                </h1>

                {/* Member Summary */}
                <div className="bg-white rounded-lg shadow p-6 mb-6">
                    <div className="grid grid-cols-3 gap-6">
                        <div>
                            <div className="text-sm text-gray-600">{__('Member')}</div>
                            <div className="text-lg font-semibold">{member.name}</div>
                            <div className="text-sm text-gray-500">#{member.membership_number}</div>
                        </div>
                        <div>
                            <div className="text-sm text-gray-600">{__('Year')}</div>
                            <select
                                value={year}
                                onChange={(e) => router.get(`/payments/member/${member.id}?year=${e.target.value}`)}
                                className="mt-1 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                            >
                                {availableYears.map(y => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <div className="text-sm text-gray-600">{__('Total Paid (:year)', { year })}</div>
                            <div className="text-2xl font-bold text-green-600">
                                {totalPaid.toLocaleString(numberLocale())} RSD
                            </div>
                        </div>
                    </div>
                </div>

                {/* Payment History Table */}
                <div className="bg-white rounded-lg shadow overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                                    {__('Month')}
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                                    {__('Expected')}
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                                    {__('Paid')}
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                                    {__('Status')}
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                                    {__('Date')}
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                                    {__('Method')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {payments.length > 0 ? (
                                payments.map((payment) => (
                                    <tr key={payment.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                            {monthNames[payment.payment_month]}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {payment.expected_amount ? `${parseFloat(payment.expected_amount).toLocaleString(numberLocale())} RSD` : '−'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            {payment.paid_amount ? `${parseFloat(payment.paid_amount).toLocaleString(numberLocale())} RSD` : '−'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {getStatusBadge(payment.payment_status)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {payment.payment_date || '−'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {payment.payment_method ? ({ cash: __('Cash'), card: __('Card'), bank_transfer: __('Bank transfer') }[payment.payment_method] || payment.payment_method.replace('_', ' ')) : '−'}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                                        {__('No payment records found for :year', { year })}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </Layout>
    );
}
