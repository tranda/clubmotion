import { Link, router, usePage } from '@inertiajs/react';
import { Fragment, useEffect, useMemo, useState } from 'react';
import Layout from '../../Components/Layout';
import { __, __n } from '../../i18n';

const ROLE_BADGE_STYLES = {
    admin:     'bg-red-100 text-red-800',
    superuser: 'bg-purple-100 text-purple-800',
    coach:     'bg-green-100 text-green-800',
    user:      'bg-gray-100 text-gray-700',
};

function RoleBadge({ name }) {
    if (!name) return null;
    const style = ROLE_BADGE_STYLES[name] || ROLE_BADGE_STYLES.user;
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${style}`}> {__(name)} </span>
    );
}

export default function Index({ members, filter, categoryStats }) {
    const { auth } = usePage().props;
    const viewerIsAdmin = auth.user?.role?.name === 'admin';
    const viewOnly = auth.user?.role?.name === 'coach';
    const [viewMode, setViewMode] = useState('list');
    const [genderFilter, setGenderFilter] = useState('');
    const [sortBy, setSortByState] = useState(() => {
        try { return localStorage.getItem('membersSort') === 'name' ? 'name' : 'id'; } catch { return 'id'; }
    });
    const setSortBy = (value) => {
        setSortByState(value);
        try { localStorage.setItem('membersSort', value); } catch { /* ignore */ }
    };

    // id = membership number.
    const sortedMembers = useMemo(() => {
        const byName = (a, b) => (a.name || '').localeCompare(b.name || '');
        const list = members.filter((m) => !genderFilter || (genderFilter === 'none' ? !m.gender : m.gender === genderFilter));
        if (sortBy === 'name') return list.sort(byName);
        return list.sort((a, b) => (a.membership_number ?? Infinity) - (b.membership_number ?? Infinity));
    }, [members, sortBy, genderFilter]);

    const readStored = (key) => {
        try { return localStorage.getItem(key) || ''; } catch { return ''; }
    };
    const [groupBy, setGroupByState] = useState(() => readStored('membersGroupBy'));
    const [groupBy2, setGroupBy2State] = useState(() => readStored('membersGroupBy2'));
    const store = (key, value) => {
        try { localStorage.setItem(key, value); } catch { /* ignore */ }
    };
    const setGroupBy = (value) => {
        setGroupByState(value);
        store('membersGroupBy', value);
        // The second level must differ from the first (and needs a first).
        if (!value || value === groupBy2) {
            setGroupBy2State('');
            store('membersGroupBy2', '');
        }
    };
    const setGroupBy2 = (value) => {
        setGroupBy2State(value);
        store('membersGroupBy2', value);
    };

    // Split members into groups (kept in the chosen sort order inside each group).
    const groupItems = (list, by) => {
        if (by === 'gender') {
            return [['M', __('Male')], ['F', __('Female')], ['', __('Gender not set')]]
                .map(([key, label]) => ({ key: `g-${key}`, label, items: list.filter((m) => (m.gender || '') === key) }))
                .filter((g) => g.items.length > 0);
        }
        if (by === 'category') {
            const order = new Map();
            list.forEach((m) => {
                const key = m.category?.id ?? 'none';
                if (!order.has(key)) order.set(key, { key: `c-${key}`, label: m.category?.category_name || __('No category'), category: m.category, items: [] });
                order.get(key).items.push(m);
            });
            const age = (g) => (g.category ? g.category.min_age ?? 999 : 1000);
            return [...order.values()].sort((a, b) => age(a) - age(b) || a.label.localeCompare(b.label));
        }
        return [{ key: 'all', label: null, items: list }];
    };

    // Flat list of sections: level-1 headers, optional level-2 headers, members.
    const groups = useMemo(() => {
        const first = groupItems(sortedMembers, groupBy);
        if (!groupBy || !groupBy2) return first.map((g) => ({ ...g, level: 1 }));
        return first.flatMap((g) => [
            { key: g.key, label: g.label, level: 1, count: g.items.length, items: [] },
            ...groupItems(g.items, groupBy2).map((sub) => ({ ...sub, key: `${g.key}-${sub.key}`, level: 2 })),
        ]);
    }, [sortedMembers, groupBy, groupBy2]);
    const handleFilterChange = (e) => {
        const value = e.target.value;
        router.get('/members', { filter: value }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const navigateToMember = (id) => {
        // Remember where we were so "Back to Members" returns to the same spot
        try {
            sessionStorage.setItem('membersReturn', JSON.stringify({
                url: window.location.pathname + window.location.search,
                y: window.scrollY,
            }));
        } catch (e) {}
        router.visit(`/members/${id}`);
    };

    // Restore the scroll position saved when a member was opened
    useEffect(() => {
        let saved = null;
        try {
            saved = JSON.parse(sessionStorage.getItem('membersReturn') || 'null');
            sessionStorage.removeItem('membersReturn');
        } catch (e) {}
        if (!saved || !saved.y) return;
        const id = requestAnimationFrame(() => window.scrollTo(0, saved.y));
        return () => cancelAnimationFrame(id);
    }, []);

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

    return (
        <Layout>
            <div className="py-4">
                {/* Header with Filter */}
                <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <h1 className="text-2xl font-bold text-gray-800">{__('Members')}</h1>

                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                        <label htmlFor="filter" className="text-sm text-gray-600">{__('Show:')}</label>
                        <select
                            id="filter"
                            value={filter === undefined || filter === null ? 'active' : filter}
                            onChange={handleFilterChange}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="all">{__('All')}</option>
                            <option value="active">{__('Active')}</option>
                        </select>
                        <select
                            aria-label={__('Gender')}
                            value={genderFilter}
                            onChange={(e) => setGenderFilter(e.target.value)}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="">{__('All genders')}</option>
                            <option value="M">{__('Male')}</option>
                            <option value="F">{__('Female')}</option>
                            <option value="none">{__('Not set')}</option>
                        </select>
                        <select
                            aria-label={__('Group by')}
                            value={groupBy}
                            onChange={(e) => setGroupBy(e.target.value)}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="">{__('No grouping')}</option>
                            <option value="gender">{__('Group by gender')}</option>
                            <option value="category">{__('Group by category')}</option>
                        </select>
                        {groupBy && (
                            <select
                                aria-label={__('Then group by')}
                                value={groupBy2}
                                onChange={(e) => setGroupBy2(e.target.value)}
                                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            >
                                <option value="">{__('Then: none')}</option>
                                {groupBy !== 'gender' && <option value="gender">{__('Then by gender')}</option>}
                                {groupBy !== 'category' && <option value="category">{__('Then by category')}</option>}
                            </select>
                        )}
                        <label htmlFor="sort" className="text-sm text-gray-600 ml-2">{__('Sort:')}</label>
                        <select
                            id="sort"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="id">{__('ID')}</option>
                            <option value="name">{__('Name')}</option>
                        </select>
                    </div>
                </div>

                {/* View Toggle and Add Member Button */}
                <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    {/* View Toggle */}
                    <div className="flex gap-2">
                        <button
                            onClick={() => setViewMode('list')}
                            className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                                viewMode === 'list'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                            }`}
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                            </svg>
                            {__('List')}
                        </button>
                        <button
                            onClick={() => setViewMode('stats')}
                            className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                                viewMode === 'stats'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                            }`}
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                            {__('Stats')}
                        </button>
                    </div>

                    {/* Fill missing genders */}
                    {!viewOnly && viewMode === 'list' && members.some((m) => !m.gender) && (
                        <Link href="/members/gender-guess" className="text-sm text-blue-600 hover:text-blue-800 sm:ml-auto sm:mr-4">
                            {__('Fill gender from names (:count)', { count: members.filter((m) => !m.gender).length })}
                        </Link>
                    )}

                    {/* Add Member Button */}
                    {!viewOnly && viewMode === 'list' && (
                        <Link
                            href="/members/create"
                            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md"
                        >
                            <svg className="w-5 h-5 mr-2" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                                <path d="M12 4v16m8-8H4" />
                            </svg>
                            {__('Add New Member')}
                        </Link>
                    )}
                </div>

                {/* List View */}
                {viewMode === 'list' && (
                <div className="bg-white rounded-lg shadow overflow-hidden">
                    {/* Desktop Table View (hidden on mobile) */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{__('Name')}</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{__('ID')}</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{__('Image')}</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{__('DOB')}</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{__('Gender')}</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{__('Phone')}</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{__('Email')}</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{__('Category')}</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{__('Registration')}</th>
                                    {viewerIsAdmin && (
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{__('Role')}</th>
                                    )}
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{__('Active')}</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {groups.map((g) => (
                                    <Fragment key={g.key}>
                                        {g.label && (
                                            <tr className={g.level === 2 ? 'bg-gray-50' : 'bg-gray-100'}>
                                                <td colSpan={viewerIsAdmin ? 12 : 11} className={`py-2 text-sm text-gray-700 ${g.level === 2 ? 'pl-10 pr-6 font-medium' : 'px-6 font-semibold'}`}>
                                                    {g.label} <span className="font-normal text-gray-500">({g.count ?? g.items.length})</span>
                                                </td>
                                            </tr>
                                        )}
                                {g.items.map((member, index) => (
                                    <tr
                                        key={member.id}
                                        onClick={() => navigateToMember(member.id)}
                                        className="hover:bg-gray-50 cursor-pointer transition-colors"
                                    >
                                        <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-900">{index + 1}</td>
                                        <td className="px-6 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                                            {member.user_id && <span className="text-green-600 mr-2">✓</span>}
                                            {member.name}
                                        </td>
                                        <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-500">{member.membership_number}</td>
                                        <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-500">
                                            {member.image ? (
                                                <img
                                                    src={`/storage/${member.image}`}
                                                    alt={member.name}
                                                    className="h-10 w-10 rounded-full object-cover"
                                                />
                                            ) : (
                                                <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                                                    <span className="text-xs text-gray-500">{__('No pic')}</span>
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-500">{member.date_of_birth}</td>
                                        <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-500">{member.gender || '−'}</td>
                                        <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-500">{member.phone}</td>
                                        <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-500">{member.email}</td>
                                        <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-500">
                                            {member.category?.category_name || 'N/A'}
                                        </td>
                                        <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-500">{member.registration_date}</td>
                                        {viewerIsAdmin && (
                                            <td className="px-6 py-2 whitespace-nowrap text-sm">
                                                <RoleBadge name={member.user?.role?.name} />
                                            </td>
                                        )}
                                        <td className="px-6 py-2 whitespace-nowrap text-sm">
                                            {member.is_active ? '✅' : '❌'}
                                        </td>
                                    </tr>
                                ))}
                                    </Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Card View (visible on mobile only) */}
                    <div className="md:hidden divide-y divide-gray-200">
                        {groups.map((g) => (
                            <Fragment key={g.key}>
                                {g.label && (
                                    <div className={`py-2 text-sm text-gray-700 ${g.level === 2 ? 'pl-8 pr-4 bg-gray-50 font-medium' : 'px-4 bg-gray-100 font-semibold'}`}>
                                        {g.label} <span className="font-normal text-gray-500">({g.count ?? g.items.length})</span>
                                    </div>
                                )}
                        {g.items.map((member, index) => (
                            <div
                                key={member.id}
                                onClick={() => navigateToMember(member.id)}
                                className="p-4 hover:bg-gray-50 active:bg-gray-100 transition-colors cursor-pointer"
                            >
                                <div className="flex items-start gap-3">
                                    {/* Member Image */}
                                    <div className="flex-shrink-0">
                                        {member.image ? (
                                            <img
                                                src={`/storage/${member.image}`}
                                                alt={member.name}
                                                className="h-16 w-16 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="h-16 w-16 rounded-full bg-gray-200 flex items-center justify-center">
                                                <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                                                </svg>
                                            </div>
                                        )}
                                    </div>

                                    {/* Member Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-lg font-semibold text-gray-900 truncate">
                                                {member.user_id && <span className="text-green-600 mr-2">✓</span>}
                                                {member.name}
                                            </h3>
                                            <span className="ml-2">{member.is_active ? '✅' : '❌'}</span>
                                        </div>
                                        <div className="flex items-center gap-2 flex-wrap text-sm text-gray-500">
                                            <span>ID: {member.membership_number}{member.gender && ` · ${member.gender === 'M' ? __('Male') : __('Female')}`}</span>
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                                {member.category?.category_name || 'N/A'}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-500">{member.email}</p>
                                        <p className="text-sm text-gray-500">{member.phone}</p>
                                        {(member.registration_date || viewerIsAdmin) && (
                                            <div className="mt-1 flex items-center justify-between gap-2 text-xs text-gray-500">
                                                <span>{member.registration_date && __('Registered: :date', { date: member.registration_date })}</span>
                                                {viewerIsAdmin && <RoleBadge name={member.user?.role?.name} />}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                            </Fragment>
                        ))}
                    </div>

                    {/* Empty State */}
                    {sortedMembers.length === 0 && (
                        <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                            <h3 className="mt-2 text-sm font-medium text-gray-900">{__('No members found')}</h3>
                            <p className="mt-1 text-sm text-gray-500">{__('Get started by adding a new member.')}</p>
                        </div>
                    )}
                </div>
                )}

                {/* Stats View */}
                {viewMode === 'stats' && categoryStats && (
                    <div className="bg-white rounded-lg shadow p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-6">{__('Members by Category')}</h3>
                        <div className="relative">
                            {(() => {
                                
                                const maxCount = Math.max(...categoryStats.map(c => c.count));
                                const chartHeight = 300;

                                return (
                                    <div>
                                        <div className="flex items-end justify-between gap-2" style={{ height: `${chartHeight}px` }}>
                                            {categoryStats.map((category, idx) => {
                                                const barHeight = maxCount > 0 ? (category.count / maxCount) * (chartHeight - 40) : 0;
                                                const colors = [
                                                    'bg-blue-500',
                                                    'bg-green-500',
                                                    'bg-purple-500',
                                                    'bg-orange-500',
                                                    'bg-pink-500',
                                                    'bg-indigo-500',
                                                    'bg-teal-500',
                                                    'bg-red-500'
                                                ];
                                                const color = colors[idx % colors.length];

                                                return (
                                                    <div key={idx} className="flex-1 flex flex-col items-center justify-end">
                                                        {/* Count on top */}
                                                        <div className="text-sm font-semibold text-gray-700 mb-1">
                                                            {category.count}
                                                        </div>
                                                        {/* Bar */}
                                                        <div
                                                            className={`w-full rounded-t-lg transition-all hover:opacity-80 ${color}`}
                                                            style={{ height: `${barHeight}px`, minHeight: category.count > 0 ? '20px' : '0' }}
                                                            title={`${category.name}: ${__n(':count member|:count members', category.count)}`}
                                                        />
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        {/* Category names on X-axis */}
                                        <div className="flex justify-between gap-2 mt-3">
                                            {categoryStats.map((category, idx) => (
                                                <div key={idx} className="flex-1 text-center text-sm font-medium text-gray-900">
                                                    {category.name}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>
                        <div className="mt-6 text-sm text-gray-500 text-center">
                            {filter === 'active' ? __('Distribution of active members across categories') : __('Distribution of all members across categories')}
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}
