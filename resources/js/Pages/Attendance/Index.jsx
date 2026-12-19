import { useState, useEffect } from 'react';
import { router, usePage, Link } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import ConfirmModal from '../../Components/ConfirmModal';
import axios from 'axios';
import { __, __n, dateLocale, locale, sessionTypeName } from '../../i18n';

export default function AttendanceIndex({ attendanceGrid: initialGrid, sessions, sessionTotals: initialTotals, sessionTypes, year, month, sessionTypeFilter, filter, stats, userMonthlyData, yearlyData }) {
    const { auth, errors = {} } = usePage().props;
    const canManage = ['admin', 'superuser', 'coach'].includes(auth.user?.role?.name);

    const [selectedYear, setSelectedYear] = useState(year);
    const [selectedMonth, setSelectedMonth] = useState(month);
    const [selectedSessionType, setSelectedSessionType] = useState(sessionTypeFilter);
    const [selectedFilter, setSelectedFilter] = useState(filter);
    const [attendanceGrid, setAttendanceGrid] = useState(initialGrid);
    const [sessionTotals, setSessionTotals] = useState(initialTotals);

    // Default view mode: calendar for mobile, grid for desktop
    const getDefaultViewMode = () => {
        return window.innerWidth < 768 ? 'calendar' : 'grid';
    };
    const [viewMode, setViewMode] = useState(getDefaultViewMode());
    const [selectedDate, setSelectedDate] = useState(null);
    const [showDayModal, setShowDayModal] = useState(false);
    const [showNewSessionModal, setShowNewSessionModal] = useState(false);
    const [editingSession, setEditingSession] = useState(null);
    const [newSession, setNewSession] = useState({
        date: '',
        start_time: '',
        session_type_id: 1,
        notes: '',
    });

    // "18:00:00" → "18:00"
    const hhmm = (t) => (t ? t.slice(0, 5) : '');

    // Update local state when props change (e.g., filter changes)
    useEffect(() => {
        setAttendanceGrid(initialGrid);
        setSessionTotals(initialTotals);
    }, [initialGrid, initialTotals]);

    // Pull to refresh
    useEffect(() => {
        let startY = 0;
        let isPulling = false;

        const handleTouchStart = (e) => {
            if (window.scrollY === 0) {
                startY = e.touches[0].pageY;
                isPulling = true;
            }
        };

        const handleTouchMove = (e) => {
            if (!isPulling) return;
            const currentY = e.touches[0].pageY;
            const pullDistance = currentY - startY;
            if (pullDistance > 100) {
                isPulling = false;
                router.reload();
            }
        };

        const handleTouchEnd = () => {
            isPulling = false;
        };

        document.addEventListener('touchstart', handleTouchStart);
        document.addEventListener('touchmove', handleTouchMove);
        document.addEventListener('touchend', handleTouchEnd);

        return () => {
            document.removeEventListener('touchstart', handleTouchStart);
            document.removeEventListener('touchmove', handleTouchMove);
            document.removeEventListener('touchend', handleTouchEnd);
        };
    }, []);

    const monthNames = [
        __('January'), __('February'), __('March'), __('April'), __('May'), __('June'),
        __('July'), __('August'), __('September'), __('October'), __('November'), __('December')
    ];

    const handleAttendanceToggle = (memberId, sessionId, currentValue) => {
        if (!canManage) return;

        const newValue = !currentValue;

        // Optimistically update the UI immediately
        setAttendanceGrid(prevGrid => {
            return prevGrid.map(member => {
                if (member.id === memberId) {
                    const updatedSessions = member.sessions.map(session => {
                        if (session.session_id === sessionId) {
                            return { ...session, present: newValue };
                        }
                        return session;
                    });

                    // Recalculate total
                    const total = updatedSessions.filter(s => s.present).length;

                    return {
                        ...member,
                        sessions: updatedSessions,
                        total: total
                    };
                }
                return member;
            });
        });

        // Update session totals
        setSessionTotals(prevTotals => {
            const currentTotal = prevTotals[sessionId] || 0;
            return {
                ...prevTotals,
                [sessionId]: newValue ? currentTotal + 1 : currentTotal - 1
            };
        });

        // Send to backend using axios (no page reload)
        axios.post('/attendance/mark', {
            records: [{
                member_id: memberId,
                session_id: sessionId,
                present: newValue,
            }]
        }).catch(() => {
            // If error, reload to get correct state from server
            router.reload({ only: ['attendanceGrid', 'sessionTotals'] });
        });
    };

    // Members who said "I'm coming" but aren't marked present yet (a suggestion for trainers).
    const pendingSignups = (sessionId) => attendanceGrid.filter(m =>
        m.sessions.some(s => s.session_id === sessionId && s.signed_up && !s.present)
    );

    const applySignups = (sessionId) => {
        if (!canManage) return;
        const ids = pendingSignups(sessionId).map(m => m.id);
        if (ids.length === 0) return;

        setAttendanceGrid(prevGrid => prevGrid.map(member => {
            if (!ids.includes(member.id)) return member;
            const updatedSessions = member.sessions.map(s => s.session_id === sessionId ? { ...s, present: true } : s);
            return { ...member, sessions: updatedSessions, total: updatedSessions.filter(s => s.present).length };
        }));
        setSessionTotals(prev => ({ ...prev, [sessionId]: (prev[sessionId] || 0) + ids.length }));

        axios.post('/attendance/mark', {
            records: ids.map(id => ({ member_id: id, session_id: sessionId, present: true })),
        }).catch(() => {
            router.reload({ only: ['attendanceGrid', 'sessionTotals'] });
        });
    };

    const handleCreateSession = (e) => {
        e.preventDefault();

        router.post('/attendance/sessions', newSession, {
            preserveScroll: true,
            onSuccess: (page) => {
                setShowNewSessionModal(false);
                setNewSession({ date: '', start_time: '', session_type_id: 1, notes: '' });

                // Find the newly created session and open the day modal
                const newSessionDate = newSession.date;
                const sessionsOnDate = page.props.sessions.filter(s => s.date === newSessionDate);

                if (sessionsOnDate.length > 0) {
                    // Calculate attendance count for the day
                    let attendanceCount = 0;
                    sessionsOnDate.forEach(session => {
                        attendanceCount += (page.props.sessionTotals?.[session.id] || 0);
                    });

                    // Parse date to get day number
                    const dateObj = new Date(newSessionDate);
                    const day = dateObj.getDate();

                    // Open the day modal with the session
                    setSelectedDate({
                        day,
                        date: newSessionDate,
                        sessions: sessionsOnDate,
                        attendanceCount,
                        totalMembers: page.props.attendanceGrid.length
                    });
                    setShowDayModal(true);
                }
            }
        });
    };

    const handleUpdateSession = (sessionId) => {
        router.put(`/attendance/sessions/${sessionId}`, editingSession, {
            preserveScroll: true,
            onSuccess: () => {
                setEditingSession(null);
            }
        });
    };

    const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState(null);

    // Export: default period is the month currently shown
    const pad = (n) => String(n).padStart(2, '0');
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportParams, setExportParams] = useState({
        from: `${year}-${pad(month)}-01`,
        to: `${year}-${pad(month)}-${pad(new Date(year, month, 0).getDate())}`,
        format: 'xlsx',
    });

    const handleExport = (e) => {
        e.preventDefault();
        const params = new URLSearchParams({
            from: exportParams.from,
            to: exportParams.to,
            format: exportParams.format,
            filter: selectedFilter || 'active',
        });
        if (selectedSessionType) params.append('session_type_id', selectedSessionType);
        window.location.href = `/attendance/export?${params.toString()}`;
        setShowExportModal(false);
    };
    const handleDeleteSession = (sessionId) => setConfirmDeleteSessionId(sessionId);
    const confirmDeleteSession = () => {
        if (!confirmDeleteSessionId) return;
        const sessionId = confirmDeleteSessionId;
        setConfirmDeleteSessionId(null);
        router.delete(`/attendance/sessions/${sessionId}`, {
            preserveScroll: true,
            onSuccess: (page) => {
                // If the day modal is open, update it or close it
                if (showDayModal && selectedDate) {
                    // Get the remaining sessions for this date from the updated data
                    const remainingSessions = page.props.sessions.filter(s => s.date === selectedDate.date);

                    if (remainingSessions.length > 0) {
                        // Still have sessions on this day, update the modal
                        let attendanceCount = 0;
                        remainingSessions.forEach(session => {
                            attendanceCount += (page.props.sessionTotals?.[session.id] || 0);
                        });

                        setSelectedDate({
                            ...selectedDate,
                            sessions: remainingSessions,
                            attendanceCount,
                            totalMembers: page.props.attendanceGrid.length
                        });
                    } else {
                        // No more sessions on this day, close the modal
                        setShowDayModal(false);
                        setSelectedDate(null);
                    }
                }
            }
        });
    };

    const getSessionTypeColor = (sessionTypeId) => {
        const sessionType = sessionTypes.find(st => st.id === sessionTypeId);
        return sessionType?.color || '#3B82F6';
    };

    // Generate calendar days for the selected month
    const generateCalendarDays = () => {
        const firstDay = new Date(selectedYear, selectedMonth - 1, 1);
        const lastDay = new Date(selectedYear, selectedMonth, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay(); // 0 = Sunday

        // Convert Sunday (0) to 7, so Monday becomes 0
        const mondayBasedDay = startingDayOfWeek === 0 ? 6 : startingDayOfWeek - 1;

        const days = [];

        // Add empty cells for days before the month starts
        for (let i = 0; i < mondayBasedDay; i++) {
            days.push(null);
        }

        // Add days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const daySessions = sessions.filter(s => s.date === dateStr);

            let attendanceCount = 0;
            daySessions.forEach(session => {
                attendanceCount += sessionTotals[session.id] || 0;
            });

            days.push({
                day,
                date: dateStr,
                sessions: daySessions,
                attendanceCount,
                totalMembers: attendanceGrid.length
            });
        }

        return days;
    };

    const handleDayClick = (dayData) => {
        if (dayData && dayData.sessions.length > 0) {
            setSelectedDate(dayData);
            setShowDayModal(true);
        }
    };

    return (
        <Layout>
            <div className="py-6">
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-3xl font-bold text-gray-900">{__('Attendance Tracking')}</h1>
                            <Link
                                href={`/attendance/yearly?year=${selectedYear}`}
                                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 transition-colors"
                            >
                                <svg className="w-4 h-4" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                    <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                {__('Yearly view')}
                            </Link>
                        </div>
                        <p className="text-gray-600 mt-1">{__('Track member attendance for training sessions')}</p>
                    </div>

                    {/* View Toggle */}
                    <div className="flex bg-gray-100 rounded-lg p-1">
                        <button
                            onClick={() => setViewMode('grid')}
                            className={`px-4 py-2 rounded-md transition-colors ${
                                viewMode === 'grid'
                                    ? 'bg-white text-blue-600 shadow'
                                    : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            <svg className="w-5 h-5" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                <path d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                        </button>
                        <button
                            onClick={() => setViewMode('calendar')}
                            className={`px-4 py-2 rounded-md transition-colors ${
                                viewMode === 'calendar'
                                    ? 'bg-white text-blue-600 shadow'
                                    : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            <svg className="w-5 h-5" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </button>
                        <button
                            onClick={() => setViewMode('stats')}
                            className={`px-4 py-2 rounded-md transition-colors ${
                                viewMode === 'stats'
                                    ? 'bg-white text-blue-600 shadow'
                                    : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            <svg className="w-5 h-5" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Filters */}
                <div className="bg-white rounded-lg shadow p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">{__('Members')}</label>
                            <select
                                value={selectedFilter}
                                onChange={(e) => {
                                    const newFilter = e.target.value;
                                    setSelectedFilter(newFilter);
                                    router.get('/attendance', {
                                        year: selectedYear,
                                        month: selectedMonth,
                                        session_type_id: selectedSessionType || undefined,
                                        filter: newFilter,
                                    }, {
                                        preserveState: true,
                                        preserveScroll: true,
                                    });
                                }}
                                className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                            >
                                <option value="active">{__('Active')}</option>
                                <option value="all">{__('All')}</option>
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">{__('Month')}</label>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => {
                                        let newMonth = selectedMonth - 1;
                                        let newYear = selectedYear;
                                        if (newMonth < 1) {
                                            newMonth = 12;
                                            newYear = selectedYear - 1;
                                        }
                                        setSelectedMonth(newMonth);
                                        setSelectedYear(newYear);
                                        router.get('/attendance', {
                                            year: newYear,
                                            month: newMonth,
                                            session_type_id: selectedSessionType || undefined,
                                            filter: selectedFilter,
                                        }, {
                                            preserveState: true,
                                            preserveScroll: true,
                                        });
                                    }}
                                    className="p-2 rounded-md border border-gray-300 hover:bg-gray-50 transition-colors"
                                    title={__('Previous month')}
                                >
                                    <svg className="w-5 h-5 text-gray-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                        <path d="M15 19l-7-7 7-7" />
                                    </svg>
                                </button>
                                <div className="flex-1 text-center font-medium text-gray-900 py-2 px-4 bg-gray-50 rounded-md border border-gray-300">
                                    {monthNames[selectedMonth - 1]} {selectedYear}
                                </div>
                                <button
                                    onClick={() => {
                                        let newMonth = selectedMonth + 1;
                                        let newYear = selectedYear;
                                        if (newMonth > 12) {
                                            newMonth = 1;
                                            newYear = selectedYear + 1;
                                        }
                                        setSelectedMonth(newMonth);
                                        setSelectedYear(newYear);
                                        router.get('/attendance', {
                                            year: newYear,
                                            month: newMonth,
                                            session_type_id: selectedSessionType || undefined,
                                            filter: selectedFilter,
                                        }, {
                                            preserveState: true,
                                            preserveScroll: true,
                                        });
                                    }}
                                    className="p-2 rounded-md border border-gray-300 hover:bg-gray-50 transition-colors"
                                    title={__('Next month')}
                                >
                                    <svg className="w-5 h-5 text-gray-600" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                        <path d="M9 5l7 7-7 7" />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">{__('Session Type')}</label>
                            <select
                                value={selectedSessionType || ''}
                                onChange={(e) => {
                                    const newType = e.target.value ? parseInt(e.target.value) : null;
                                    setSelectedSessionType(newType);
                                    router.get('/attendance', {
                                        year: selectedYear,
                                        month: selectedMonth,
                                        session_type_id: newType || undefined,
                                        filter: selectedFilter,
                                    }, {
                                        preserveState: true,
                                        preserveScroll: true,
                                    });
                                }}
                                className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                            >
                                <option value="">{__('All Types')}</option>
                                {sessionTypes.map(type => (
                                    <option key={type.id} value={type.id}>{sessionTypeName(type.name)}</option>
                                ))}
                            </select>
                        </div>

                        {canManage && (
                            <div>
                                <button
                                    onClick={() => {
                                        const today = new Date();
                                        const localDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                                        setNewSession({ date: localDate, session_type_id: 1, notes: '' });
                                        setShowNewSessionModal(true);
                                    }}
                                    className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                                >
                                    {__('+ Add Session')}
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Session Type Legend and Import */}
                <div className="bg-white rounded-lg shadow p-4 mb-6">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-medium text-gray-700">{__('Session Types:')}</h3>
                        {canManage && (
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setShowExportModal(true)}
                                    className="text-sm bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors"
                                >
                                    {__('📤 Export')}
                                </button>
                                <Link
                                    href="/attendance/import"
                                    className="text-sm bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
                                >
                                    {__('📥 Import CSV')}
                                </Link>
                            </div>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-3">
                        {sessionTypes.map(type => (
                            <div key={type.id} className="flex items-center gap-2">
                                <div
                                    className="w-4 h-4 rounded"
                                    style={{ backgroundColor: type.color }}
                                />
                                <span className="text-sm text-gray-600">{sessionTypeName(type.name)}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Grid View */}
                {viewMode === 'grid' && sessions.length > 0 && (
                    <div className="bg-white rounded-lg shadow overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="sticky left-0 z-10 bg-gray-50 px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            {__('Member')}
                                        </th>
                                        <th className="sticky left-0 z-10 bg-gray-50 px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ left: '200px' }}>
                                            #
                                        </th>
                                        {sessions.map(session => {
                                            const isEditingThisSession = editingSession?.id === session.id;
                                            return (
                                                <th
                                                    key={session.id}
                                                    className="px-4 py-3 text-center text-xs font-medium text-white uppercase tracking-wider relative group"
                                                    style={{ backgroundColor: getSessionTypeColor(session.session_type_id) }}
                                                >
                                                    {isEditingThisSession ? (
                                                        <div className="flex flex-col gap-1">
                                                            <select
                                                                value={editingSession.session_type_id}
                                                                onChange={(e) => setEditingSession({ ...editingSession, session_type_id: parseInt(e.target.value) })}
                                                                className="text-xs text-gray-900 border-gray-300 rounded px-1 py-0.5"
                                                                onClick={(e) => e.stopPropagation()}
                                                            >
                                                                {sessionTypes.map(type => (
                                                                    <option key={type.id} value={type.id}>{sessionTypeName(type.name)}</option>
                                                                ))}
                                                            </select>
                                                            <div className="flex gap-1 justify-center">
                                                                <button
                                                                    onClick={() => handleUpdateSession(session.id)}
                                                                    className="bg-green-500 text-white rounded px-2 py-0.5 text-xs hover:bg-green-600"
                                                                    title={__('Save')}
                                                                >
                                                                    ✓
                                                                </button>
                                                                <button
                                                                    onClick={() => setEditingSession(null)}
                                                                    className="bg-gray-500 text-white rounded px-2 py-0.5 text-xs hover:bg-gray-600"
                                                                    title={__('Cancel')}
                                                                >
                                                                    ✗
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div>
                                                            {new Date(session.date).getDate()}
                                                            {session.start_time && <span className="block text-[10px] normal-case opacity-90">{hhmm(session.start_time)}</span>}
                                                            <br />
                                                            <span className="text-xs opacity-90">
                                                                ({sessionTotals[session.id] || 0})
                                                            </span>
                                                            {canManage && pendingSignups(session.id).length > 0 && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => applySignups(session.id)}
                                                                    className="mt-1 block mx-auto rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-semibold normal-case text-amber-950 hover:bg-amber-300"
                                                                    title={__('Mark members who said “I\'m coming” as present')}
                                                                >
                                                                    +{__n(':count coming|:count coming', pendingSignups(session.id).length)}
                                                                </button>
                                                            )}
                                                        </div>
                                                    )}
                                                    {canManage && !isEditingThisSession && (
                                                        <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 flex gap-1">
                                                            <button
                                                                onClick={() => setEditingSession({ id: session.id, session_type_id: session.session_type_id, start_time: hhmm(session.start_time), notes: session.notes || '' })}
                                                                className="bg-blue-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-blue-600 transition-opacity"
                                                                title={__('Edit session type')}
                                                            >
                                                                ✎
                                                            </button>
                                                            <button
                                                                onClick={() => handleDeleteSession(session.id)}
                                                                className="bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600 transition-opacity"
                                                                title={__('Delete session')}
                                                            >
                                                                ×
                                                            </button>
                                                        </div>
                                                    )}
                                                </th>
                                            );
                                        })}
                                        <th className="bg-gray-50 px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            {__('Total')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {attendanceGrid.map(member => (
                                        <tr key={member.id} className="hover:bg-gray-50">
                                            <td className="sticky left-0 z-10 bg-white px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                {member.name}
                                            </td>
                                            <td className="sticky z-10 bg-white px-6 py-4 whitespace-nowrap text-sm text-gray-500" style={{ left: '200px' }}>
                                                {member.membership_number}
                                            </td>
                                            {member.sessions.map((session, idx) => (
                                                <td key={idx} className="px-4 py-4 text-center">
                                                    <input
                                                        type="checkbox"
                                                        checked={session.present}
                                                        onChange={() => handleAttendanceToggle(member.id, session.session_id, session.present)}
                                                        disabled={!canManage}
                                                        title={canManage && session.signed_up ? __('Said “I\'m coming”') : undefined}
                                                        className={`w-5 h-5 rounded ${canManage ? 'cursor-pointer' : 'cursor-not-allowed'} text-blue-600 focus:ring-blue-500 ${
                                                            canManage && session.signed_up && !session.present ? 'ring-2 ring-amber-400 ring-offset-1 bg-amber-50' : ''
                                                        }`}
                                                    />
                                                </td>
                                            ))}
                                            <td className="bg-gray-50 px-6 py-4 text-center text-sm font-semibold text-gray-900">
                                                {member.total}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {viewMode === 'grid' && sessions.length === 0 && (
                    <div className="bg-white rounded-lg shadow p-12 text-center">
                        <p className="text-gray-500">{__('No sessions found for :month :year', { month: monthNames[selectedMonth - 1], year: selectedYear })}</p>
                        {canManage && (
                            <button
                                onClick={() => {
                                    const today = new Date();
                                    const localDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                                    setNewSession({ date: localDate, session_type_id: 1, notes: '' });
                                    setShowNewSessionModal(true);
                                }}
                                className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors"
                            >
                                {__('Create First Session')}
                            </button>
                        )}
                    </div>
                )}

                {/* Calendar View */}
                {viewMode === 'calendar' && (
                    <div className="bg-white rounded-lg shadow p-6">
                        <div className="grid grid-cols-7 gap-2">
                            {/* Week day headers - Monday first */}
                            {[__('Mon'), __('Tue'), __('Wed'), __('Thu'), __('Fri'), __('Sat'), __('Sun')].map(day => (
                                <div key={day} className="text-center font-semibold text-gray-600 py-2">
                                    {day}
                                </div>
                            ))}

                            {/* Calendar days */}
                            {generateCalendarDays().map((dayData, idx) => {
                                const today = new Date();
                                const isToday = dayData &&
                                    dayData.date === `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

                                return (
                                    <div
                                        key={idx}
                                        onClick={() => handleDayClick(dayData)}
                                        className={`min-h-24 border rounded-lg p-2 ${
                                            dayData
                                                ? dayData.sessions.length > 0
                                                    ? 'bg-blue-50 border-blue-200 cursor-pointer hover:bg-blue-100'
                                                    : 'bg-gray-50 border-gray-200'
                                                : 'bg-transparent border-transparent'
                                        } ${isToday ? 'ring-2 ring-blue-500' : ''}`}
                                    >
                                        {dayData && (
                                            <>
                                                <div className={`text-sm font-semibold mb-1 ${isToday ? 'text-blue-600' : 'text-gray-700'}`}>
                                                    {dayData.day}
                                                </div>
                                            {dayData.sessions.length > 0 && (
                                                <div className="space-y-1">
                                                    <div className="flex gap-1 mb-1">
                                                        {dayData.sessions.map(session => (
                                                            <div
                                                                key={session.id}
                                                                className="w-2 h-2 rounded-full"
                                                                style={{ backgroundColor: getSessionTypeColor(session.session_type_id) }}
                                                                title={`${sessionTypeName(sessionTypes.find(t => t.id === session.session_type_id)?.name) || ''}${session.start_time ? ' ' + hhmm(session.start_time) : ''}`}
                                                            />
                                                        ))}
                                                    </div>
                                                    <div className="text-xs text-gray-600">
                                                        {dayData.attendanceCount}/{dayData.totalMembers}
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Stats View */}
                {viewMode === 'stats' && stats && (
                    <div className="space-y-6">
                        {/* Overview Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="text-sm text-gray-600 mb-1">{__('Total Sessions')}</div>
                                <div className="text-3xl font-bold text-blue-600">{stats.total_sessions}</div>
                            </div>
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="text-sm text-gray-600 mb-1">{__('Active Members')}</div>
                                <div className="text-3xl font-bold text-green-600">{stats.total_members}</div>
                            </div>
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="text-sm text-gray-600 mb-1">{__('Total Attendance')}</div>
                                <div className="text-3xl font-bold text-purple-600">{stats.total_attendance}</div>
                            </div>
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="text-sm text-gray-600 mb-1">{__('Attendance Rate')}</div>
                                <div className="text-3xl font-bold text-orange-600">{stats.attendance_rate}%</div>
                                {stats.rate_change !== 0 && (
                                    <div className={`text-sm mt-1 ${stats.rate_change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {stats.rate_change > 0 ? '↑' : '↓'} {__(':percent% vs last month', { percent: Math.abs(stats.rate_change) })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Member Rankings - Full Width */}
                        <div className="bg-white rounded-lg shadow p-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">{__('Member Rankings')}</h3>
                            {stats.all_attendees_ranked && stats.all_attendees_ranked.length > 0 ? (
                                <div className="max-h-96 overflow-y-auto">
                                    <div className="space-y-2">
                                        {stats.all_attendees_ranked.map((member) => (
                                            <div key={member.rank} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm bg-blue-100 text-blue-600">
                                                        {member.rank}
                                                    </div>
                                                    <div>
                                                        <div className="font-medium text-gray-900">{member.name}</div>
                                                        <div className="text-sm text-gray-500">{__n(':count sessions|:count sessions', member.total)}</div>
                                                    </div>
                                                </div>
                                                <div className={`text-lg font-semibold ${
                                                    member.rate === 100 ? 'text-green-600' :
                                                    member.rate >= 75 ? 'text-blue-600' :
                                                    member.rate >= 50 ? 'text-yellow-600' : 'text-gray-600'
                                                }`}>{member.rate}%</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <p className="text-gray-500">{__('No attendance data available')}</p>
                            )}
                        </div>

                        {/* Session Type Breakdown */}
                        <div className="bg-white rounded-lg shadow p-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">{__('Session Type Breakdown')}</h3>
                            {stats.session_type_stats && stats.session_type_stats.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {stats.session_type_stats.map((type, idx) => (
                                        <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="flex items-center gap-2">
                                                    <div
                                                        className="w-3 h-3 rounded-full"
                                                        style={{ backgroundColor: type.color }}
                                                    />
                                                    <span className="font-medium text-gray-900">{sessionTypeName(type.type_name)}</span>
                                                </div>
                                                <span className="text-sm text-gray-600">{__n(':count sessions|:count sessions', type.count)}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <div className="flex-1 bg-gray-200 rounded-full h-2">
                                                    <div
                                                        className="h-2 rounded-full"
                                                        style={{
                                                            backgroundColor: type.color,
                                                            width: `${(type.count / stats.total_sessions) * 100}%`
                                                        }}
                                                    />
                                                </div>
                                                <span className="text-sm text-gray-600 w-16 text-right">
                                                    {__('Avg: :count', { count: type.avg_attendance })}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-gray-500">{__('No session data available')}</p>
                            )}
                        </div>

                        {/* Most Attended Session */}
                        {stats.most_attended_session && (
                            <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg shadow p-6 text-white">
                                <h3 className="text-lg font-semibold mb-2">{__('Most Attended Session')}</h3>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="text-2xl font-bold">
                                            {new Date(stats.most_attended_session.date).toLocaleDateString(locale === 'en' ? 'en-US' : dateLocale, {
                                                month: 'long',
                                                day: 'numeric',
                                                year: 'numeric'
                                            })}
                                        </div>
                                        <div className="text-blue-100 mt-1">{stats.most_attended_session.type}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-4xl font-bold">{stats.most_attended_session.attendance}</div>
                                        <div className="text-blue-100">{__('attendees')}</div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* My Monthly Attendance Chart - For logged-in user */}
                        {userMonthlyData && userMonthlyData.length > 0 && (
                            <div className="bg-white rounded-lg shadow p-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-6">{__('My Monthly Attendance - :year', { year: selectedYear })}</h3>
                                <div className="relative">
                                    {(() => {
                                        const maxAttendance = Math.max(...userMonthlyData.map(d => d.attendance), 1);
                                        const chartHeight = 300;

                                        return (
                                            <div className="flex items-end justify-between gap-2" style={{ height: `${chartHeight}px` }}>
                                                {userMonthlyData.map((data, idx) => {
                                                    const barHeight = maxAttendance > 0 ? (data.attendance / maxAttendance) * (chartHeight - 40) : 0;
                                                    const isCurrentMonth = data.month === selectedMonth;

                                                    return (
                                                        <div key={idx} className="flex-1 flex flex-col items-center justify-end">
                                                            {/* Attendance value on top */}
                                                            {(data.attendance > 0 || data.sessions > 0) && (
                                                                <div className="text-xs font-semibold text-gray-700 mb-1">
                                                                    {data.attendance}/{data.sessions}
                                                                </div>
                                                            )}
                                                            {/* Bar */}
                                                            <div
                                                                className={`w-full rounded-t-lg transition-all hover:opacity-80 ${
                                                                    isCurrentMonth ? 'bg-green-600' : 'bg-green-400'
                                                                }`}
                                                                style={{ height: `${barHeight}px`, minHeight: data.attendance > 0 ? '20px' : '0' }}
                                                                title={__(':month: :attended/:sessions sessions attended', { month: __(data.month_name), attended: data.attendance, sessions: data.sessions })}
                                                            />
                                                            {/* Month label */}
                                                            <div className={`text-xs mt-2 font-medium ${
                                                                isCurrentMonth ? 'text-green-600' : 'text-gray-600'
                                                            }`}>
                                                                {__(data.month_name)}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        );
                                    })()}
                                </div>
                                <div className="mt-4 text-sm text-gray-500 text-center">
                                    {__('Your personal attendance throughout the year • Current month highlighted in darker green')}
                                </div>
                            </div>
                        )}

                        {/* Monthly Attendance Bar Chart - All members */}
                        {stats.monthly_data && stats.monthly_data.length > 0 && (
                            <div className="bg-white rounded-lg shadow p-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-6">{__('Monthly Attendance Trend - :year', { year: selectedYear })}</h3>
                                <div className="relative">
                                    {/* Find max value for scaling */}
                                    {(() => {
                                        const maxAttendance = Math.max(...stats.monthly_data.map(d => d.attendance));
                                        const chartHeight = 300;

                                        return (
                                            <div className="flex items-end justify-between gap-2" style={{ height: `${chartHeight}px` }}>
                                                {stats.monthly_data.map((data, idx) => {
                                                    const barHeight = maxAttendance > 0 ? (data.attendance / maxAttendance) * (chartHeight - 40) : 0;
                                                    const isCurrentMonth = data.month === selectedMonth;

                                                    return (
                                                        <div key={idx} className="flex-1 flex flex-col items-center justify-end">
                                                            {/* Attendance value on top */}
                                                            {data.attendance > 0 && (
                                                                <div className="text-xs font-semibold text-gray-700 mb-1">
                                                                    {data.attendance}
                                                                </div>
                                                            )}
                                                            {/* Bar */}
                                                            <div
                                                                className={`w-full rounded-t-lg transition-all hover:opacity-80 ${
                                                                    isCurrentMonth ? 'bg-blue-600' : 'bg-blue-400'
                                                                }`}
                                                                style={{ height: `${barHeight}px` }}
                                                                title={__(':month: :attended attendees (:sessions sessions)', { month: __(data.month_name), attended: data.attendance, sessions: data.sessions })}
                                                            />
                                                            {/* Month label */}
                                                            <div className={`text-xs mt-2 font-medium ${
                                                                isCurrentMonth ? 'text-blue-600' : 'text-gray-600'
                                                            }`}>
                                                                {__(data.month_name)}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        );
                                    })()}
                                </div>
                                <div className="mt-4 text-sm text-gray-500 text-center">
                                    {__('Hover over bars to see details • Current month highlighted in darker blue')}
                                </div>
                            </div>
                        )}

                        {/* Yearly Attendance Trend Chart */}
                        {yearlyData && yearlyData.length > 0 && (
                            <div className="bg-white rounded-lg shadow p-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-6">{__('Yearly Attendance Trend')}</h3>
                                <div className="relative">
                                    {(() => {
                                        const maxAttendance = Math.max(...yearlyData.map(d => d.attendance));
                                        const chartHeight = 300;

                                        return (
                                            <div className="flex items-end justify-between gap-2" style={{ height: `${chartHeight}px` }}>
                                                {yearlyData.map((data, idx) => {
                                                    const barHeight = maxAttendance > 0 ? (data.attendance / maxAttendance) * (chartHeight - 40) : 0;
                                                    const isCurrentYear = data.year === selectedYear;

                                                    return (
                                                        <div key={idx} className="flex-1 flex flex-col items-center justify-end">
                                                            {/* Attendance value on top */}
                                                            {data.attendance > 0 && (
                                                                <div className="text-xs font-semibold text-gray-700 mb-1">
                                                                    {data.attendance}
                                                                </div>
                                                            )}
                                                            {/* Bar */}
                                                            <div
                                                                className={`w-full rounded-t-lg transition-all hover:opacity-80 ${
                                                                    isCurrentYear ? 'bg-green-600' : 'bg-green-400'
                                                                }`}
                                                                style={{ height: `${barHeight}px`, minHeight: data.attendance > 0 ? '20px' : '0' }}
                                                                title={__(':year: :attended total attendances (:sessions sessions)', { year: data.year, attended: data.attendance, sessions: data.sessions })}
                                                            />
                                                            {/* Year label */}
                                                            <div className={`text-sm mt-2 font-medium ${
                                                                isCurrentYear ? 'text-green-600' : 'text-gray-600'
                                                            }`}>
                                                                {data.year}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        );
                                    })()}
                                </div>
                                <div className="mt-4 text-sm text-gray-500 text-center">
                                    {__('Total attendance records per year • Current year highlighted in darker green')}
                                </div>
                            </div>
                        )}

                    </div>
                )}

                {/* New Session Modal */}
                {showExportModal && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg max-w-md w-full p-6">
                            <h2 className="text-2xl font-bold text-gray-900 mb-4">{__('Export Attendance')}</h2>
                            <form onSubmit={handleExport}>
                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">{__('From')}</label>
                                            <input
                                                type="date"
                                                required
                                                value={exportParams.from}
                                                onChange={(e) => setExportParams({ ...exportParams, from: e.target.value })}
                                                className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">{__('To')}</label>
                                            <input
                                                type="date"
                                                required
                                                min={exportParams.from}
                                                value={exportParams.to}
                                                onChange={(e) => setExportParams({ ...exportParams, to: e.target.value })}
                                                className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{__('Format')}</label>
                                        <div className="flex gap-4">
                                            {['xlsx', 'csv', 'pdf'].map((f) => (
                                                <label key={f} className="flex items-center gap-2 text-sm">
                                                    <input
                                                        type="radio"
                                                        name="export_format"
                                                        value={f}
                                                        checked={exportParams.format === f}
                                                        onChange={() => setExportParams({ ...exportParams, format: f })}
                                                    />
                                                    {f.toUpperCase()}
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    <p className="text-xs text-gray-500">
                                        {selectedFilter === 'all' ? __('Uses the current filters: all members') : __('Uses the current filters: active members')}
                                        {selectedSessionType ? `, ${sessionTypes.find(t => t.id === Number(selectedSessionType))?.name || __('selected session type')}` : __(', all session types')}.
                                    </p>
                                </div>
                                <div className="flex gap-3 mt-6">
                                    <button
                                        type="submit"
                                        className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                                    >
                                        {__('Download')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowExportModal(false)}
                                        className="flex-1 bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300"
                                    >
                                        {__('Cancel')}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {showNewSessionModal && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg max-w-md w-full p-6">
                            <h2 className="text-2xl font-bold text-gray-900 mb-4">{__('Add New Session')}</h2>
                            <form onSubmit={handleCreateSession}>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{__('Date')}</label>
                                        <input
                                            type="date"
                                            value={newSession.date}
                                            onChange={(e) => setNewSession({ ...newSession, date: e.target.value })}
                                            required
                                            className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{__('Start time (optional)')}</label>
                                        <input
                                            type="time"
                                            value={newSession.start_time}
                                            onChange={(e) => setNewSession({ ...newSession, start_time: e.target.value })}
                                            className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                                        />
                                        <p className="mt-1 text-xs text-gray-500">{__('Needed when a day has more than one session of the same type.')}</p>
                                        {errors.start_time && <p className="mt-1 text-sm text-red-600">{errors.start_time}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{__('Session Type')}</label>
                                        <select
                                            value={newSession.session_type_id}
                                            onChange={(e) => setNewSession({ ...newSession, session_type_id: parseInt(e.target.value) })}
                                            className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                                        >
                                            {sessionTypes.map(type => (
                                                <option key={type.id} value={type.id}>{sessionTypeName(type.name)}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{__('Notes (optional)')}</label>
                                        <textarea
                                            value={newSession.notes}
                                            onChange={(e) => setNewSession({ ...newSession, notes: e.target.value })}
                                            rows={3}
                                            className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-end gap-3 mt-6">
                                    <button
                                        type="button"
                                        onClick={() => setShowNewSessionModal(false)}
                                        className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                                    >
                                        {__('Cancel')}
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                                    >
                                        {__('Create Session')}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Day Detail Modal */}
                {showDayModal && selectedDate && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                            {/* Header */}
                            <div className="p-6 border-b border-gray-200">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="text-2xl font-bold text-gray-900">
                                            {new Date(selectedDate.date).toLocaleDateString(locale === 'en' ? 'en-US' : dateLocale, {
                                                weekday: 'long',
                                                year: 'numeric',
                                                month: 'long',
                                                day: 'numeric'
                                            })}
                                        </h2>
                                        <p className="text-sm text-gray-600 mt-1">
                                            {selectedDate.sessions.length} session{selectedDate.sessions.length !== 1 ? 's' : ''} • {
                                                // Calculate total attendance dynamically from current sessionTotals
                                                selectedDate.sessions.reduce((sum, session) => sum + (sessionTotals[session.id] || 0), 0)
                                            }/{selectedDate.totalMembers} total attended
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setShowDayModal(false)}
                                        className="text-gray-400 hover:text-gray-600"
                                    >
                                        <svg className="w-6 h-6" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                            <path d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="flex-1 overflow-y-auto p-6">
                                {selectedDate.sessions.map((session) => {
                                    const sessionType = sessionTypes.find(t => t.id === session.session_type_id);
                                    const attendedCount = sessionTotals[session.id] || 0;

                                    const isEditing = editingSession?.id === session.id;

                                    return (
                                        <div key={session.id} className="mb-6 last:mb-0">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center gap-3">
                                                    <div
                                                        className="w-4 h-4 rounded-full"
                                                        style={{ backgroundColor: sessionType?.color }}
                                                    />
                                                    {isEditing ? (
                                                        <select
                                                            value={editingSession.session_type_id}
                                                            onChange={(e) => setEditingSession({ ...editingSession, session_type_id: parseInt(e.target.value) })}
                                                            className="text-lg font-semibold border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                                                        >
                                                            {sessionTypes.map(type => (
                                                                <option key={type.id} value={type.id}>{sessionTypeName(type.name)}</option>
                                                            ))}
                                                        </select>
                                                    ) : (
                                                        <h3 className="text-lg font-semibold text-gray-900">
                                                            {sessionTypeName(sessionType?.name)}
                                                            {session.start_time && <span className="ml-2 font-normal text-gray-600">{hhmm(session.start_time)}</span>}
                                                        </h3>
                                                    )}
                                                    {isEditing && (
                                                        <input
                                                            type="time"
                                                            value={editingSession.start_time || ''}
                                                            onChange={(e) => setEditingSession({ ...editingSession, start_time: e.target.value })}
                                                            className="text-sm border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                                                            title={__('Start time (optional)')}
                                                        />
                                                    )}
                                                    <span className="text-sm text-gray-600">
                                                        {__(':attended/:total attended', { attended: attendedCount, total: selectedDate.totalMembers })}
                                                    </span>
                                                </div>
                                                {canManage && (
                                                    <div className="flex gap-2">
                                                        {isEditing ? (
                                                            <>
                                                                <button
                                                                    onClick={() => handleUpdateSession(session.id)}
                                                                    className="text-blue-600 hover:text-blue-700 text-sm"
                                                                >
                                                                    {__('Save')}
                                                                </button>
                                                                <button
                                                                    onClick={() => setEditingSession(null)}
                                                                    className="text-gray-600 hover:text-gray-700 text-sm"
                                                                >
                                                                    {__('Cancel')}
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <button
                                                                    onClick={() => setEditingSession({ id: session.id, session_type_id: session.session_type_id, start_time: hhmm(session.start_time), notes: session.notes || '' })}
                                                                    className="text-blue-600 hover:text-blue-700 text-sm"
                                                                >
                                                                    {__('Edit')}
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDeleteSession(session.id)}
                                                                    className="text-red-600 hover:text-red-700 text-sm"
                                                                >
                                                                    {__('Delete')}
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            {isEditing && errors.start_time && <p className="mb-2 text-sm text-red-600">{errors.start_time}</p>}
                                            {isEditing ? (
                                                <textarea
                                                    value={editingSession.notes}
                                                    onChange={(e) => setEditingSession({ ...editingSession, notes: e.target.value })}
                                                    placeholder={__('Notes (optional)')}
                                                    rows={2}
                                                    className="w-full text-sm border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 mb-4"
                                                />
                                            ) : (
                                                session.notes && (
                                                    <p className="text-sm text-gray-600 mb-4 italic">{session.notes}</p>
                                                )
                                            )}

                                            {canManage && pendingSignups(session.id).length > 0 && (
                                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                                                    <span>{__n(':count said “I\'m coming” and are not marked yet.|:count said “I\'m coming” and are not marked yet.', pendingSignups(session.id).length)}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => applySignups(session.id)}
                                                        className="rounded-md bg-amber-500 px-3 py-1 font-semibold text-white hover:bg-amber-600"
                                                    >
                                                        {__('Mark them present')}
                                                    </button>
                                                </div>
                                            )}

                                            {/* Member List */}
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                                    {attendanceGrid.map(member => {
                                                        const memberSession = member.sessions.find(s => s.session_id === session.id);
                                                        const isPresent = memberSession?.present || false;
                                                        const signedUp = canManage && (memberSession?.signed_up || false);

                                                        return (
                                                            <label
                                                                key={member.id}
                                                                className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-colors ${
                                                                    isPresent ? 'bg-green-100' : 'hover:bg-gray-100'
                                                                } ${!canManage ? 'cursor-default' : ''}`}
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isPresent}
                                                                    onChange={() => handleAttendanceToggle(member.id, session.id, isPresent)}
                                                                    disabled={!canManage}
                                                                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 disabled:opacity-50"
                                                                />
                                                                <div className="flex items-center gap-2 flex-1">
                                                                    <span className="text-sm font-medium text-gray-900">
                                                                        {member.membership_number}
                                                                    </span>
                                                                    <span className="text-sm text-gray-700">{member.name}</span>
                                                                    {signedUp && (
                                                                        <span className={`text-xs px-2 py-0.5 rounded ${isPresent ? 'bg-green-200 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                                                                            {__('coming')}
                                                                        </span>
                                                                    )}
                                                                    {member.exempt_display && (
                                                                        <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">
                                                                            {member.exempt_display}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Footer */}
                            <div className="p-6 border-t border-gray-200 bg-gray-50">
                                <div className="flex justify-end">
                                    <button
                                        onClick={() => setShowDayModal(false)}
                                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                                    >
                                        {__('Close')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <ConfirmModal
                open={confirmDeleteSessionId !== null}
                title={__('Delete session?')}
                danger
                confirmLabel={__('Delete')}
                message={__('All attendance records for this session will be lost. This cannot be undone.')}
                onConfirm={confirmDeleteSession}
                onCancel={() => setConfirmDeleteSessionId(null)}
            />
        </Layout>
    );
}
