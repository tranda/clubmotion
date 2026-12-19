import { useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import { __, __x } from '../../i18n';

export default function Import() {
    const { flash, errors } = usePage().props;
    const [file, setFile] = useState(null);
    const [processing, setProcessing] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();

        console.log('Form submitted');
        console.log('File:', file);

        if (!file) {
            alert(__('Please select a CSV file to import'));
            return;
        }

        const formData = new FormData();
        formData.append('csv_file', file);

        console.log('Starting import...');
        setProcessing(true);

        router.post('/payments/import', formData, {
            forceFormData: true,
            onStart: () => {
                console.log('Request started');
            },
            onSuccess: (response) => {
                console.log('Success:', response);
                setProcessing(false);
            },
            onError: (errors) => {
                console.error('Import errors:', errors);
                setProcessing(false);
                alert(__('Import failed. Check console and error messages.'));
            },
            onFinish: () => {
                console.log('Request finished');
                setProcessing(false);
            },
        });
    };

    return (
        <Layout>
            <div className="py-4 max-w-4xl mx-auto">
                <h1 className="text-2xl font-bold text-gray-800 mb-6">{__('Import Payments from CSV')}</h1>

                <div className="bg-white rounded-lg shadow p-6">
                    <form onSubmit={handleSubmit}>
                        <div className="space-y-6">
                            {/* File Upload */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    {__('Upload CSV File')}
                                </label>
                                <input
                                    type="file"
                                    accept=".csv,.txt"
                                    onChange={(e) => setFile(e.target.files[0])}
                                    className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                />
                                {file && (
                                    <p className="mt-2 text-sm text-green-600">
                                        {__('Selected: :name', { name: file.name })}
                                    </p>
                                )}
                            </div>

                            {/* CSV Format Instructions */}
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                <h3 className="font-medium text-blue-900 mb-3">{__('📋 CSV Format (Auto-Detects Year & Month)')}</h3>

                                <div className="space-y-3 text-sm text-blue-800">
                                    <div>
                                        <p className="font-medium mb-1">{__('Column Format:')}</p>
                                        <code className="bg-white px-2 py-1 rounded text-xs block">
                                            Članski broj, Email, jAN 2022, fEB 2022, mAR 2022, ..., JAN 2023, FEB 2023, ...
                                        </code>
                                    </div>

                                    <div className="bg-yellow-50 border border-yellow-300 rounded p-2 mt-2">
                                        <p className="font-medium">{__('✨ Smart Import:')}</p>
                                        <ul className="list-disc ml-5 mt-1">
                                            <li>{__('Automatically detects year and month from column headers')}</li>
                                            <li>{__('Supports multiple years in one file (2022, 2023, 2024, 2025...)')}</li>
                                            <li>{__('Handles Serbian month names (mAJ, oKT, etc.)')}</li>
                                            <li>{__('First column: Membership Number, Second: Email')}</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {/* Value Types */}
                            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                                <h3 className="font-medium text-gray-900 mb-3">{__('📝 Cell Values')}</h3>
                                <ul className="space-y-2 text-sm text-gray-700">
                                    <li><strong>{__('Numbers')}</strong> {__('(e.g., 2500, 1000)')} → {__x('Marked as :status', { status: <span className="text-green-600 font-semibold">{__('paid')}</span> })}</li>
                                    <li><strong>"pocasni"</strong> → {__x('Marked as :status', { status: <span className="text-gray-600 font-semibold">{__('exempt')}</span> })} {__('(honorary member)')}</li>
                                    <li><strong>"saradnik"</strong> → {__x('Marked as :status', { status: <span className="text-gray-600 font-semibold">{__('exempt')}</span> })} {__('(associate)')}</li>
                                    <li><strong>"free"</strong> → {__x('Marked as :status', { status: <span className="text-gray-600 font-semibold">{__('exempt')}</span> })}</li>
                                    <li><strong>{__('Empty')}</strong> → {__('Skipped (no record created)')}</li>
                                </ul>
                            </div>

                            {/* Matching Logic */}
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                <h3 className="font-medium text-yellow-900 mb-2">{__('🔍 Member Matching Priority')}</h3>
                                <ol className="text-sm text-yellow-800 space-y-1 list-decimal list-inside">
                                    <li>{__x('Try to match by :field (first column)', { field: <strong>{__('Membership Number')}</strong> })}</li>
                                    <li>{__x('If not found, match by :field (second column)', { field: <strong>{__('Email')}</strong> })}</li>
                                    <li>{__('If neither matches, skip row and log error')}</li>
                                </ol>
                            </div>

                            {/* Warning */}
                            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                                <h3 className="font-medium text-orange-900 mb-2">{__('⚠️ Important Notes')}</h3>
                                <ul className="text-sm text-orange-800 space-y-1">
                                    <li>{__x('• This will :update existing payment records if they exist', { update: <strong>{__('UPDATE')}</strong> })}</li>
                                    <li>{__('• Maximum file size: 5 MB')}</li>
                                    <li>{__('• Ensure all member emails/numbers exist in the system')}</li>
                                </ul>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => router.get('/payments')}
                                    className="px-6 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                                    disabled={processing}
                                >
                                    {__('Cancel')}
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed"
                                    disabled={processing}
                                >
                                    {processing ? __('Importing...') : __('Import Payments')}
                                </button>
                            </div>
                        </div>
                    </form>

                    {/* Success Message */}
                    {flash?.success && (
                        <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-4">
                            <p className="text-green-800">{flash.success}</p>
                        </div>
                    )}

                    {/* Error Message */}
                    {flash?.error && (
                        <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
                            <p className="text-red-800">{flash.error}</p>
                        </div>
                    )}

                    {/* Validation Errors */}
                    {errors?.csv_file && (
                        <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
                            <p className="text-red-800">{errors.csv_file}</p>
                        </div>
                    )}

                    {/* Show import errors if any */}
                    {flash?.import_errors && flash.import_errors.length > 0 && (
                        <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
                            <h4 className="font-medium text-red-900 mb-2">{__('Import Errors:')}</h4>
                            <ul className="text-sm text-red-800 space-y-1">
                                {flash.import_errors.map((error, idx) => (
                                    <li key={idx}>• {error}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </Layout>
    );
}
