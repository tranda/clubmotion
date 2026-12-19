import { useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import { __, __x, __n } from '../../i18n';

export default function ImportAttendance() {
    const { flash, errors } = usePage().props;
    const [files, setFiles] = useState([]);
    const [processing, setProcessing] = useState(false);

    const handleFileChange = (e) => {
        const selectedFiles = Array.from(e.target.files);
        setFiles(selectedFiles);
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (files.length === 0) {
            alert(__('Please select at least one CSV file to import'));
            return;
        }

        const formData = new FormData();
        files.forEach((file, index) => {
            formData.append(`csv_files[${index}]`, file);
        });

        setProcessing(true);

        router.post('/attendance/import', formData, {
            forceFormData: true,
            onSuccess: () => {
                setProcessing(false);
                setFiles([]);
            },
            onError: () => {
                setProcessing(false);
                alert(__('Import failed. Check error messages.'));
            },
            onFinish: () => {
                setProcessing(false);
            },
        });
    };

    return (
        <Layout>
            <div className="py-4 max-w-4xl mx-auto">
                <h1 className="text-2xl font-bold text-gray-800 mb-6">{__('Import Attendance from CSV')}</h1>

                <div className="bg-white rounded-lg shadow p-6">
                    <form onSubmit={handleSubmit}>
                        <div className="space-y-6">
                            {/* File Upload */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    {__('Upload CSV Files (Multiple)')}
                                </label>
                                <input
                                    type="file"
                                    accept=".csv,.txt"
                                    multiple
                                    onChange={handleFileChange}
                                    className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                />
                                {files.length > 0 && (
                                    <div className="mt-2 text-sm text-green-600">
                                        <p className="font-semibold">{__n('Selected :count file:|Selected :count files:', files.length)}</p>
                                        <ul className="list-disc ml-5 mt-1">
                                            {files.map((file, idx) => (
                                                <li key={idx}>{file.name}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>

                            {/* CSV Format Instructions */}
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                <h3 className="font-medium text-blue-900 mb-3">{__('📋 CSV Format')}</h3>

                                <div className="space-y-3 text-sm text-blue-800">
                                    <div>
                                        <p className="font-medium mb-1">{__('Expected Format:')}</p>
                                        <code className="bg-white px-2 py-1 rounded text-xs block">
                                            Ime i prezime, Članski broj, 2025-09-04, 2025-09-05, 2025-09-06, ...
                                        </code>
                                    </div>

                                    <div className="bg-white rounded p-3 mt-2">
                                        <p className="font-medium mb-2">{__('Example:')}</p>
                                        <code className="text-xs block">
                                            Ime i prezime,Članski broj,2025-09-04,2025-09-05,2025-09-06<br/>
                                            Zoran Trandafilović,6,TRUE,TRUE,TRUE<br/>
                                            Snežana Rajh,5,TRUE,FALSE,TRUE
                                        </code>
                                    </div>

                                    <div className="bg-yellow-50 border border-yellow-300 rounded p-2 mt-2">
                                        <p className="font-medium">{__('✨ Import Features:')}</p>
                                        <ul className="list-disc ml-5 mt-1">
                                            <li>{__('Date columns auto-detected (format: YYYY-MM-DD, e.g., 2025-09-04)')}</li>
                                            <li>{__('Matches members by membership number (second column)')}</li>
                                            <li>{__('Creates sessions with "Training" type by default')}</li>
                                            <li>{__('TRUE/FALSE values mark attendance')}</li>
                                            <li>{__('First row automatically skipped (for totals/summary)')}</li>
                                            <li>{__('Last column automatically ignored (for totals)')}</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {/* Value Types */}
                            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                                <h3 className="font-medium text-gray-900 mb-3">{__('📝 Cell Values')}</h3>
                                <ul className="space-y-2 text-sm text-gray-700">
                                    <li><strong>TRUE</strong> → {__('Member attended session')}</li>
                                    <li><strong>FALSE</strong> → {__('Member did not attend')}</li>
                                    <li><strong>{__('Empty')}</strong> → {__('Treated as FALSE')}</li>
                                </ul>
                            </div>

                            {/* Session Type Selection */}
                            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                                <h3 className="font-medium text-purple-900 mb-2">{__('🎯 Session Type')}</h3>
                                <p className="text-sm text-purple-800">
                                    {__x('All imported sessions will be created as :type type. You can manually change session types after import if needed.', { type: <strong>"{__('Training')}"</strong> })}
                                </p>
                            </div>

                            {/* Warning */}
                            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                                <h3 className="font-medium text-orange-900 mb-2">{__('⚠️ Important Notes')}</h3>
                                <ul className="text-sm text-orange-800 space-y-1">
                                    <li>• {__x('This will :action attendance records', { action: <strong>{__('CREATE or UPDATE')}</strong> })}</li>
                                    <li>{__('• Sessions will be created if they don\'t exist for the dates')}</li>
                                    <li>{__('• Maximum file size: 5 MB')}</li>
                                    <li>{__('• Ensure all membership numbers exist in the system')}</li>
                                    <li>{__('• First row must contain column headers')}</li>
                                </ul>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => router.get('/attendance')}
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
                                    {processing ? __('Importing...') : __('Import Attendance')}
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
