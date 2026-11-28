import React, { useMemo, useState } from 'react';
import {
  Award, BookOpen, CalendarDays, ChevronRight, Compass,
  CreditCard, ExternalLink, GraduationCap, LayoutDashboard, RefreshCw,
  ShieldCheck
} from 'lucide-react';
import { CourseExplorer } from './CourseExplorer';
import { InternshipSection } from './InternshipSection';
import { assetUrl } from '../lib/assetUrl';

const formatMoney = value => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0
}).format(Number(value) || 0);

const formatDate = value => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
};

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Main menu' },
  { id: 'learning', label: 'My learning', icon: BookOpen, group: 'Main menu' },
  { id: 'certificates', label: 'Certificates', icon: Award, group: 'Main menu' },
  { id: 'payments', label: 'Payments', icon: CreditCard, group: 'Main menu' },
  { id: 'explore_courses', label: 'Explore courses', icon: Compass, group: 'Discover' },
  { id: 'explore_internships', label: 'Internships', icon: ShieldCheck, group: 'Discover' }
];

export function StudentDashboard({
  currentUser,
  courses = [],
  internships = [],
  userTransactions = [],
  verifiedCertificates = {},
  companyInfo = {},
  onSelectCourse,
  onEnrollCourse,
  userEnrolledIds = [],
  onViewCertificate,
  onRefresh,
  dbStatus = 'CONNECTING'
}) {
  const [dashboardTab, setDashboardTab] = useState('overview');
  const [refreshing, setRefreshing] = useState(false);

  const enrolledIds = useMemo(() => new Set(
    (currentUser?.enrolledCourses || userEnrolledIds).map(id => String(id))
  ), [currentUser?.enrolledCourses, userEnrolledIds]);
  const enrolledCourses = useMemo(
    () => courses.filter(course => enrolledIds.has(String(course.id))),
    [courses, enrolledIds]
  );
  const certificateList = useMemo(() => {
    const registry = Array.isArray(verifiedCertificates)
      ? verifiedCertificates
      : Object.values(verifiedCertificates || {});
    const profileCertificates = Array.isArray(currentUser?.certificates)
      ? currentUser.certificates
      : [];
    const profileIds = new Set(profileCertificates.map(item =>
      typeof item === 'string' ? item : item?.certificateId || item?.certificate_id
    ).filter(Boolean).map(id => String(id).trim().toUpperCase()));
    const studentName = currentUser?.name?.trim().toLocaleLowerCase();
    const matchingRegistry = registry.filter(certificate => {
      const id = certificate.certificateId || certificate.certificate_id;
      const name = (certificate.studentName || certificate.student_name || '').trim().toLocaleLowerCase();
      return (id && profileIds.has(String(id).trim().toUpperCase())) || (studentName && name === studentName);
    });
    const inlineCertificates = profileCertificates.filter(item => item && typeof item === 'object');
    return [...new Map([...matchingRegistry, ...inlineCertificates].map((certificate, index) => {
      const id = certificate.certificateId || certificate.certificate_id || `certificate-${index}`;
      return [String(id), {
        ...certificate,
        certificateId: certificate.certificateId || certificate.certificate_id,
        studentName: certificate.studentName || certificate.student_name || currentUser?.name,
        courseTitle: certificate.courseTitle || certificate.course_title || 'Course certificate',
        completionDate: certificate.completionDate || certificate.completion_date,
        status: certificate.status || 'Verified'
      }];
    })).values()];
  }, [currentUser?.certificates, currentUser?.name, verifiedCertificates]);

  if (!currentUser) return null;

  const title = NAV_ITEMS.find(item => item.id === dashboardTab)?.label || 'Student portal';
  const fullName = currentUser.name || 'Student';
  const initials = fullName.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const refreshDashboard = async () => {
    if (!onRefresh || refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const SidebarItem = ({ item }) => {
    const Icon = item.icon;
    const active = dashboardTab === item.id;
    return (
      <button
        type="button"
        onClick={() => setDashboardTab(item.id)}
        aria-current={active ? 'page' : undefined}
        className={`flex min-w-max items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors md:min-w-0 md:w-full ${active ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
      >
        <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
        {item.label}
      </button>
    );
  };

  const EmptyState = ({ icon: Icon, title: emptyTitle, description, action, onAction }) => (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-lg font-bold text-slate-900">{emptyTitle}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">{description}</p>
      {action && <button type="button" onClick={onAction} className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-slate-700">{action}</button>}
    </div>
  );

  return (
    <div className="-mx-[calc((100vw-100%)/2)] -my-8 min-h-[calc(100vh-80px)] bg-slate-50">
      <div className="mx-auto flex min-h-[calc(100vh-80px)] max-w-[1600px] flex-col md:flex-row">
        <aside className="border-b border-slate-200 bg-white p-4 md:sticky md:top-20 md:h-[calc(100vh-80px)] md:w-64 md:shrink-0 md:overflow-y-auto md:border-b-0 md:border-r md:p-5">
          <div className="mb-4 flex min-w-0 items-center gap-3 md:mb-7">
            {currentUser.profileImage ? (
              <img src={assetUrl(currentUser.profileImage)} alt="" className="h-11 w-11 rounded-full border border-slate-200 object-cover" />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sm font-black text-sky-700">{initials || 'S'}</div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{fullName}</p>
              <p className="truncate text-xs text-slate-500">{currentUser.email}</p>
            </div>
          </div>
          <nav aria-label="Student dashboard" className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-visible">
            {NAV_ITEMS.map((item, index) => (
              <React.Fragment key={item.id}>
                {(index === 0 || NAV_ITEMS[index - 1].group !== item.group) && (
                  <span className={`hidden px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 md:block ${index > 0 ? 'mt-2' : ''}`}>{item.group}</span>
                )}
                <SidebarItem item={item} />
              </React.Fragment>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-sky-700">Student portal</p>
                <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
              </div>
              <button
                type="button"
                onClick={refreshDashboard}
                disabled={!onRefresh || refreshing || dbStatus === 'CONNECTING'}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition-colors hover:border-sky-200 hover:text-sky-700 disabled:cursor-wait disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Refreshing' : 'Refresh'}
              </button>
            </header>

            {dbStatus === 'FALLBACK' && (
              <div role="status" className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Some account data could not be refreshed from Supabase. Check your connection and try again.
              </div>
            )}

            {dashboardTab === 'overview' && (
              <div className="space-y-6">
                <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-sky-950 to-sky-800 p-6 text-white shadow-lg sm:p-8">
                  <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
                    <div>
                      <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-sky-100">
                        <GraduationCap className="h-4 w-4" /> Learning dashboard
                      </span>
                      <h2 className="mt-4 text-2xl font-black sm:text-3xl">Welcome back, {fullName.split(' ')[0]}.</h2>
                      <p className="mt-2 max-w-xl text-sm leading-6 text-sky-100/80">Your courses, certificates and payment records are shown here from your account.</p>
                    </div>
                    <button type="button" onClick={() => setDashboardTab('explore_courses')} className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 transition-colors hover:bg-sky-50 sm:self-auto">
                      Browse courses <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </section>

                <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {[
                    { label: 'Enrolled courses', value: enrolledCourses.length, icon: BookOpen, tone: 'bg-orange-50 text-orange-600' },
                    { label: 'Certificates', value: certificateList.length, icon: Award, tone: 'bg-emerald-50 text-emerald-600' },
                    { label: 'Available internships', value: internships.length, icon: ShieldCheck, tone: 'bg-indigo-50 text-indigo-600' }
                  ].map(stat => (
                    <div key={stat.label} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.tone}`}><stat.icon className="h-5 w-5" /></div>
                      <div><p className="text-2xl font-black text-slate-900">{stat.value}</p><p className="text-xs font-semibold text-slate-500">{stat.label}</p></div>
                    </div>
                  ))}
                </section>

                <section className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(260px,0.8fr)]">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <div><h2 className="font-bold text-slate-900">Pick up where you left off</h2><p className="mt-1 text-xs text-slate-500">Your latest enrolled courses</p></div>
                      <button type="button" onClick={() => setDashboardTab('learning')} className="text-xs font-bold text-sky-700 hover:text-sky-900">All courses</button>
                    </div>
                    {enrolledCourses.length ? (
                      <div className="space-y-3">
                        {enrolledCourses.slice(0, 3).map(course => (
                          <div key={course.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
                            <img src={assetUrl(course.image || '/logo.png')} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-slate-100 object-cover" />
                            <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-900">{course.title}</p><p className="mt-1 truncate text-xs text-slate-500">{course.category || 'Course'}{course.duration ? ` · ${course.duration}` : ''}</p></div>
                            <button type="button" onClick={() => onSelectCourse?.(course)} className="shrink-0 rounded-lg bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700 hover:bg-sky-100">Details</button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
                        <p className="text-sm font-semibold text-slate-700">No courses enrolled yet</p>
                        <button type="button" onClick={() => setDashboardTab('explore_courses')} className="mt-3 text-sm font-bold text-sky-700 hover:text-sky-900">Explore the catalog</button>
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <h2 className="font-bold text-slate-900">Your profile</h2>
                    <dl className="mt-4 space-y-3 text-sm">
                      <div><dt className="text-xs font-semibold text-slate-400">Email</dt><dd className="mt-0.5 break-all font-medium text-slate-700">{currentUser.email}</dd></div>
                      <div><dt className="text-xs font-semibold text-slate-400">College</dt><dd className="mt-0.5 font-medium text-slate-700">{currentUser.collegeName || 'Not added'}</dd></div>
                      <div><dt className="text-xs font-semibold text-slate-400">Program</dt><dd className="mt-0.5 font-medium text-slate-700">{[currentUser.course, currentUser.branch].filter(Boolean).join(' · ') || 'Not added'}</dd></div>
                      <div><dt className="text-xs font-semibold text-slate-400">Member since</dt><dd className="mt-0.5 font-medium text-slate-700">{currentUser.joinedDate || '—'}</dd></div>
                    </dl>
                  </div>
                </section>
              </div>
            )}

            {dashboardTab === 'learning' && (
              <section>
                <div className="mb-5"><h2 className="text-lg font-bold text-slate-900">My enrolled courses</h2><p className="mt-1 text-sm text-slate-500">Enrollment status comes from your Supabase profile.</p></div>
                {enrolledCourses.length ? (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {enrolledCourses.map(course => (
                      <article key={course.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <img src={assetUrl(course.image || '/logo.png')} alt="" className="h-44 w-full bg-slate-100 object-cover" />
                        <div className="p-5">
                          <div className="mb-3 flex items-center justify-between gap-2"><span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold uppercase text-emerald-700">Enrolled</span><span className="text-xs text-slate-500">{course.duration || ''}</span></div>
                          <h3 className="font-bold text-slate-900">{course.title}</h3>
                          <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-500">{course.description || 'Course details will be available soon.'}</p>
                          <button type="button" onClick={() => onSelectCourse?.(course)} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700">View course details <ExternalLink className="h-4 w-4" /></button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : <EmptyState icon={BookOpen} title="No enrolled courses" description="Browse the course catalog to find a program that fits your goals." action="Explore courses" onAction={() => setDashboardTab('explore_courses')} />}
              </section>
            )}

            {dashboardTab === 'certificates' && (
              <section>
                <div className="mb-5"><h2 className="text-lg font-bold text-slate-900">Your certificates</h2><p className="mt-1 text-sm text-slate-500">Verified certificates linked to your profile.</p></div>
                {certificateList.length ? (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {certificateList.map(certificate => (
                      <article key={certificate.certificateId || certificate.courseTitle} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Award className="h-5 w-5" /></div><div className="min-w-0"><h3 className="font-bold text-slate-900">{certificate.courseTitle}</h3><p className="mt-1 break-all font-mono text-xs text-slate-500">{certificate.certificateId || 'Certificate ID pending'}</p></div></div>
                          <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-700">{certificate.status}</span>
                        </div>
                        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3"><span className="inline-flex items-center gap-1.5 text-xs text-slate-500"><CalendarDays className="h-3.5 w-3.5" />{formatDate(certificate.completionDate)}</span>
                          {certificate.certificateId && <button type="button" onClick={() => onViewCertificate?.(certificate.certificateId)} className="text-xs font-bold text-sky-700 hover:text-sky-900">Verify certificate</button>}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : <EmptyState icon={Award} title="No certificates yet" description="Certificates issued to your profile will appear here after they are added to the certificate registry." />}
              </section>
            )}

            {dashboardTab === 'payments' && (
              <section>
                <div className="mb-5"><h2 className="text-lg font-bold text-slate-900">Payment history</h2><p className="mt-1 text-sm text-slate-500">Transactions loaded from your Supabase account.</p></div>
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">Checkout is currently in demo mode. These records do not confirm that a real payment was collected.</div>
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  {userTransactions.length ? (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[680px] text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr><th className="p-4">Transaction</th><th className="p-4">Course</th><th className="p-4">Date</th><th className="p-4">Method</th><th className="p-4 text-right">Amount</th><th className="p-4 text-center">Status</th></tr></thead>
                        <tbody className="divide-y divide-slate-100">
                          {userTransactions.map(transaction => (
                            <tr key={transaction.id} className="hover:bg-slate-50"><td className="p-4 font-mono text-xs text-slate-600">{transaction.id}</td><td className="p-4 font-semibold text-slate-900">{transaction.courseTitle || transaction.course_title}</td><td className="p-4 text-slate-500">{formatDate(transaction.date || transaction.created_at)}</td><td className="p-4 text-slate-500">{transaction.method}</td><td className="p-4 text-right font-bold text-slate-900">{formatMoney(transaction.amount)}</td><td className="p-4 text-center"><span className={`rounded-md px-2 py-1 text-[10px] font-bold uppercase ${String(transaction.status).toLowerCase() === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{transaction.status || 'Recorded'}</span></td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : <div className="p-8"><EmptyState icon={CreditCard} title="No transactions yet" description="Your account transactions will appear here." /></div>}
                </div>
              </section>
            )}

            {dashboardTab === 'explore_courses' && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-1 sm:p-4">
                <CourseExplorer courses={courses} onSelectCourse={onSelectCourse} onEnrollCourse={onEnrollCourse} userEnrolledIds={userEnrolledIds} />
              </div>
            )}

            {dashboardTab === 'explore_internships' && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-1 sm:p-4">
                <InternshipSection companyInfo={companyInfo} internships={internships} currentUser={currentUser} />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
