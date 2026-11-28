import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { CourseExplorer } from './components/CourseExplorer';
import { CourseDetailModal } from './components/CourseDetailModal';
import { CertificateVerifier } from './components/CertificateVerifier';
import { PaymentModal } from './components/PaymentModal';
import { AuthModal } from './components/AuthModal';
import { StudentDashboard } from './components/StudentDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { AboutSection } from './components/AboutSection';
import { Footer } from './components/Footer';
import { InternshipSection } from './components/InternshipSection';
import { HomeSections } from './components/HomeSections';

import { supabase } from './lib/supabase';
import { assetUrl } from './lib/assetUrl';
import {
  INITIAL_COMPANY_INFO,
  INITIAL_COURSES,
  INITIAL_INTERNSHIPS,
  TESTIMONIALS
} from './data/mockData';

const profileToUser = (profile, authUser) => ({
  id: profile?.id ?? authUser?.id,
  authUserId: authUser?.id,
  name: profile?.name || authUser?.user_metadata?.name || authUser?.email?.split('@')[0] || 'Student',
  email: authUser?.email || profile?.email,
  phone: profile?.phone || authUser?.user_metadata?.phone || '',
  role: profile?.role === 'admin' && authUser?.app_metadata?.role === 'admin' ? 'admin' : 'student',
  joinedDate: profile?.joined_date,
  collegeRegNo: profile?.college_reg_no,
  collegeName: profile?.college_name,
  course: profile?.course,
  branch: profile?.branch,
  profileImage: profile?.profile_image,
  enrolledCourses: profile?.enrolled_courses || [],
  certificates: profile?.certificates || []
});

const normalizeCertificate = certificate => ({
  ...certificate,
  certificateId: String(certificate.certificate_id || certificate.certificateId || '').trim().toUpperCase(),
  studentName: certificate.student_name || certificate.studentName,
  courseTitle: certificate.course_title || certificate.courseTitle,
  completionDate: certificate.completion_date || certificate.completionDate,
  mcaCin: certificate.mca_cin || certificate.mcaCin
});

export default function App() {
  const [companyInfo] = useState(() => {
    try {
      const saved = localStorage.getItem('dibuzz_company');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.cin === "U73100BR2025PTC080924" && parsed.phone === "+91 9128458850") {
          return parsed;
        }
      }
      return INITIAL_COMPANY_INFO;
    } catch {
      return INITIAL_COMPANY_INFO;
    }
  });

  const [courses, setCourses] = useState(() => {
    try {
      const saved = localStorage.getItem('dibuzz_courses');
      return saved ? JSON.parse(saved) : INITIAL_COURSES;
    } catch {
      return INITIAL_COURSES;
    }
  });

  const [internships, setInternships] = useState(() => {
    try {
      localStorage.removeItem('dibuzz_internships');
      const saved = localStorage.getItem('dibuzz_internships');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return INITIAL_INTERNSHIPS;
    } catch {
      return INITIAL_INTERNSHIPS;
    }
  });

  const [users, setUsers] = useState([]);

  const [verifiedCertificates, setVerifiedCertificates] = useState(() => {
    try {
      const saved = localStorage.getItem('dibuzz_certs');
      const parsed = saved ? JSON.parse(saved) : [];
      const records = Array.isArray(parsed) ? parsed : Object.values(parsed || {});
      return Object.fromEntries(records.map(row => {
        const certificate = normalizeCertificate(row);
        return [certificate.certificateId, certificate];
      }).filter(([id]) => id));
    } catch {
      return {};
    }
  });

  const [transactions, setTransactions] = useState([]);

  const [faqs, setFaqs] = useState(() => {
    try {
      const saved = localStorage.getItem('dibuzz_faqs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [currentUser, setCurrentUser] = useState(null);

  const [dbStatus, setDbStatus] = useState('CONNECTING'); // 'CONNECTED' | 'FALLBACK'

  // UI state
  const [activeTab, setActiveTab] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals state
  const [detailCourse, setDetailCourse] = useState(null);
  const [paymentCourse, setPaymentCourse] = useState(null);
  const [certificateSearchId, setCertificateSearchId] = useState('');
  const [authModal, setAuthModal] = useState({ isOpen: false, mode: 'login' });

  // History & Navigation State Management (Fixes Browser & Mobile Back Button)
  const handleTabChange = (tabName) => {
    if (tabName === 'admin' && currentUser?.role !== 'admin') {
      setAuthModal({ isOpen: true, mode: 'admin' });
      return;
    }
    if (activeTab !== tabName) {
      window.history.pushState({ tab: tabName }, '', `#${tabName}`);
      setActiveTab(tabName);
    }
  };

  const handleSelectCourse = (course) => {
    if (course) {
      window.history.pushState({ tab: activeTab, modal: 'course', courseId: course.id }, '', `#course-${course.id}`);
    }
    setDetailCourse(course);
  };

  const handleViewCertificate = (certificateId) => {
    setCertificateSearchId(String(certificateId).trim().toUpperCase());
    handleTabChange('verify');
  };

  const handleOpenAuthModal = (mode = 'login') => {
    window.history.pushState({ tab: activeTab, modal: 'auth', mode }, '', `#auth-${mode}`);
    setAuthModal({ isOpen: true, mode });
  };

  const handleToggleMobileMenu = (isOpen) => {
    if (isOpen) {
      window.history.pushState({ tab: activeTab, modal: 'drawer' }, '', `#drawer`);
    }
    setMobileMenuOpen(isOpen);
  };

  // Sync browser & mobile hardware back button (popstate event listener)
  useEffect(() => {
    if (!window.history.state) {
      window.history.replaceState({ tab: 'home' }, '', '#home');
    }

    const handlePopState = (e) => {
      // Priority 1: Close top active modal if open
      if (authModal.isOpen) {
        setAuthModal({ isOpen: false, mode: 'login' });
        return;
      }
      if (paymentCourse) {
        setPaymentCourse(null);
        return;
      }
      if (detailCourse) {
        setDetailCourse(null);
        return;
      }
      if (mobileMenuOpen) {
        setMobileMenuOpen(false);
        return;
      }

      // Priority 2: Restore tab state from history
      if (e.state && e.state.tab) {
        setActiveTab(e.state.tab);
      } else {
        setActiveTab('home');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [authModal.isOpen, paymentCourse, detailCourse, mobileMenuOpen]);

  useEffect(() => {
    if (activeTab === 'admin' && currentUser?.role !== 'admin') {
      setActiveTab('home');
      setAuthModal({ isOpen: true, mode: 'admin' });
    }
  }, [activeTab, currentUser?.role]);

  const fetchData = async () => {
    let session;
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      session = data.session;
    } catch (error) {
      console.error('Could not read Supabase session:', error);
      setDbStatus('FALLBACK');
      return false;
    }
    const isAdmin = session?.user?.app_metadata?.role === 'admin';
    let queries;
    try {
      queries = await Promise.all([
      supabase.from('courses').select('*').order('id', { ascending: false }),
      supabase.from('internships').select('*').order('id', { ascending: false }),
      supabase.from('faqs').select('*').order('id', { ascending: false }),
      supabase.from('certificates').select('*').order('created_at', { ascending: false }),
      session ? supabase.from('transactions').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      isAdmin
        ? supabase.from('profiles').select('*').order('id', { ascending: false })
        : session
          ? supabase.from('profiles').select('*').eq('email', session.user.email).limit(1)
          : Promise.resolve({ data: [], error: null })
      ]);
    } catch (err) {
      console.error('Supabase request failed:', err);
      setDbStatus('FALLBACK');
      return false;
    }
    const [coursesResult, internshipsResult, faqsResult, certificatesResult, transactionsResult, profilesResult] = queries;
    const results = [coursesResult, internshipsResult, faqsResult, certificatesResult, transactionsResult, profilesResult];
    const hasErrors = results.some(result => result.error);
    for (const result of results) if (result.error) console.error('Supabase data fetch failed:', result.error);

    try {
      const dbCourses = coursesResult.data;
      if (dbCourses) {
        setCourses(dbCourses.map(c => ({
          ...c,
          originalPrice: Number(c.original_price || c.originalPrice),
          price: Number(c.price),
          studentsCount: Number(c.students_count || c.studentsCount || 100),
          reviewsCount: Number(c.reviews_count || c.reviewsCount || 50),
          highlights: typeof c.highlights === 'string' ? JSON.parse(c.highlights) : (c.highlights || []),
          syllabus: typeof c.syllabus === 'string' ? JSON.parse(c.syllabus) : (c.syllabus || [])
        })));
      }

      const dbInts = internshipsResult.data;
      if (dbInts) setInternships(dbInts.map(i => ({
        id: i.id,
        title: i.title,
        company: i.company,
        type: i.type,
        stipend: i.stipend,
        mode: i.mode,
        duration: i.duration,
        openings: Number(i.openings || 5),
        badge: i.badge,
        skills: typeof i.skills === 'string' ? JSON.parse(i.skills) : (i.skills || []),
        description: i.description,
        image: i.image,
        lastDateToApply: i.last_date || i.lastDateToApply || '2026'
      })));

      const dbProfiles = profilesResult.data;
      if (dbProfiles) setUsers(dbProfiles.map(p => ({
        id: p.id,
        authUserId: p.auth_user_id,
        name: p.name,
        email: p.email,
        phone: p.phone,
        role: p.role || 'student',
        joinedDate: p.joined_date || p.joinedDate || 'Jan 01, 2025',
        enrolledCourses: p.enrolled_courses || [],
        certificates: p.certificates || [],
        profileImage: p.profile_image || p.profileImage || null
      })));
      
      const dbFaqs = faqsResult.data;
      if (dbFaqs) setFaqs(dbFaqs);
      if (transactionsResult.data) setTransactions(transactionsResult.data.map(t => ({
        id: t.id,
        userName: t.user_name,
        userEmail: t.user_email,
        courseTitle: t.course_title,
        amount: Number(t.amount),
        method: t.method,
        status: t.status,
        date: t.created_at
      })));
      if (certificatesResult.data) {
        const records = certificatesResult.data.map(normalizeCertificate);
        setVerifiedCertificates(Object.fromEntries(records.filter(certificate => certificate.certificateId).map(certificate => [certificate.certificateId, certificate])));
      }

      setDbStatus(hasErrors ? 'FALLBACK' : 'CONNECTED');
      return !hasErrors;
    } catch (err) {
      console.warn('Supabase fetch error:', err);
      setDbStatus('FALLBACK');
      return false;
    }
  };

  // 1. Fetch live data from Supabase Cloud DB on load
  useEffect(() => {
    localStorage.removeItem('dibuzz_users');
    localStorage.removeItem('dibuzz_current_user');
    localStorage.removeItem('dibuzz_txns');
    fetchData();

    // Setup Realtime Subscriptions
    const channel = supabase.channel('schema-db-changes')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'internships' }, () => fetchData())
          .on('postgres_changes', { event: '*', schema: 'public', table: 'courses' }, () => fetchData())
          .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => fetchData())
          .on('postgres_changes', { event: '*', schema: 'public', table: 'faqs' }, () => fetchData())
          .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => fetchData())
          .on('postgres_changes', { event: '*', schema: 'public', table: 'certificates' }, () => fetchData())
          .subscribe((status) => {
            if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setDbStatus('FALLBACK');
          });

        return () => {
          supabase.removeChannel(channel);
        };
  }, []);

  // Save to localStorage as backup
  useEffect(() => {
    localStorage.setItem('dibuzz_company', JSON.stringify(companyInfo));
  }, [companyInfo]);

  useEffect(() => {
    localStorage.setItem('dibuzz_courses', JSON.stringify(courses));
  }, [courses]);

  useEffect(() => {
    localStorage.setItem('dibuzz_internships', JSON.stringify(internships));
  }, [internships]);

  useEffect(() => {
    localStorage.setItem('dibuzz_certs', JSON.stringify(verifiedCertificates));
  }, [verifiedCertificates]);

  useEffect(() => {
    localStorage.setItem('dibuzz_faqs', JSON.stringify(faqs));
  }, [faqs]);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) console.error('Could not restore Supabase session:', error);
      if (!active || !session?.user) return;
      const { data: profile, error: profileError } = await supabase
        .from('profiles').select('*').eq('email', session.user.email).maybeSingle();
      if (profileError) console.error('Could not load account profile:', profileError);
      if (!active) return;
      const user = profileToUser(profile, session.user);
      if (!profile) {
        await supabase.auth.signOut();
        return;
      }
      setCurrentUser(user);
      setActiveTab(user.role === 'admin' ? 'admin' : 'dashboard');
      await fetchData();
    };
    restoreSession();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        setCurrentUser(null);
        setActiveTab('home');
      } else if (event === 'SIGNED_IN') {
        window.setTimeout(async () => {
          const { data: profile, error } = await supabase
            .from('profiles').select('*').eq('email', session.user.email).maybeSingle();
          if (error) console.error('Could not load account profile:', error);
          if (!active) return;
          const { data: { session: currentSession } } = await supabase.auth.getSession();
          if (currentSession?.access_token !== session.access_token) return;
          const user = profileToUser(profile, session.user);
          if (!profile) {
            await supabase.auth.signOut();
            return;
          }
          setCurrentUser(user);
          setActiveTab(user.role === 'admin' ? 'admin' : 'dashboard');
          await fetchData();
        }, 0);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Auth Handlers
  const handleLogin = async (email, password, expectedRole = 'student') => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (error || !data.user) return { error: error?.message || 'Authentication failed.' };
      const { data: profile, error: profileError } = await supabase
        .from('profiles').select('*').eq('email', cleanEmail).maybeSingle();
      if (profileError) console.error('Could not load account profile:', profileError);
      if (profileError || !profile) {
        await supabase.auth.signOut();
        return { error: 'Your account profile is missing. Apply the Supabase setup SQL and try again.' };
      }
      const found = profileToUser(profile, data.user);
      if (found.role !== expectedRole) {
        await supabase.auth.signOut();
        return { error: expectedRole === 'admin'
          ? 'This account is not set up as an admin. Use Student Login or contact the site administrator.'
          : 'This is an admin account. Please use Admin Login.' };
      }
      setCurrentUser(found);
      setAuthModal({ isOpen: false, mode: 'login' });
      setActiveTab(found.role === 'admin' ? 'admin' : 'dashboard');
      setUsers(prev => prev.some(user => user.email === found.email) ? prev : [found, ...prev]);
      void fetchData();
      return true;
    } catch (err) {
      console.error('Supabase sign in failed:', err);
      return { error: 'Could not connect to Supabase. Please try again.' };
    }
  };

  const handleRegister = async (userData) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: userData.email,
        password: userData.password,
        options: { data: {
          name: userData.name,
          phone: userData.phone,
          collegeRegNo: userData.collegeRegNo,
          collegeName: userData.collegeName,
          course: userData.course,
          branch: userData.branch
        } }
      });
      if (error) throw error;
      if (!data.user) throw new Error('Supabase did not return a new user.');

      const fallbackProfile = {
        name: userData.name,
        email: userData.email,
        phone: userData.phone,
        role: 'student',
        joined_date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        college_reg_no: userData.collegeRegNo,
        college_name: userData.collegeName,
        course: userData.course,
        branch: userData.branch,
        enrolled_courses: [],
        certificates: []
      };

      if (!data.session) {
        // Older projects lack the Auth profile trigger; the secure migration creates this row automatically.
        await supabase.from('profiles').insert(fallbackProfile);
        return { success: true, message: 'Account created. Check your email to confirm it, then sign in.' };
      }

      let { data: profile, error: profileError } = await supabase
        .from('profiles').select('*').eq('email', userData.email).maybeSingle();
      if (profileError) throw profileError;
      if (!profile) {
        const { error: insertError } = await supabase.from('profiles').insert(fallbackProfile);
        if (insertError) throw insertError;
        const result = await supabase.from('profiles').select('*').eq('email', userData.email).single();
        profile = result.data;
        profileError = result.error;
      }
      if (profileError) throw profileError;
      const newUser = profileToUser(profile, data.user);
      setUsers(prev => [newUser, ...prev.filter(user => user.email !== newUser.email)]);
      setCurrentUser(newUser);
      setAuthModal({ isOpen: false, mode: 'login' });
      setActiveTab('dashboard');
      void fetchData();
      return { success: true };
    } catch (err) {
      console.error('Supabase sign up failed:', err);
      return { error: err };
    }
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error('Supabase sign out failed:', error);
    setCurrentUser(null);
    setActiveTab('home');
  };

  // Payment Enrollment Handler
  const handleEnrollTrigger = (course) => {
    if (!currentUser) {
      setAuthModal({ isOpen: true, mode: 'login' });
      return;
    }
    setPaymentCourse(course);
  };

  const handlePaymentSuccess = async (courseId, receiptData) => {
    if (!currentUser?.email) throw new Error('Sign in again before enrolling in a course.');
    const updatedUser = {
      ...currentUser,
      enrolledCourses: Array.from(new Set([...(currentUser.enrolledCourses || []), courseId]))
    };

    const newTxn = {
      id: receiptData.txnId,
      userName: receiptData.studentName,
      userEmail: currentUser.email,
      courseTitle: receiptData.courseTitle,
      amount: receiptData.amount,
      method: receiptData.method,
      status: 'SUCCESS',
      date: receiptData.date
    };
    const previousEnrollments = currentUser.enrolledCourses || [];
    const { data: updatedProfile, error: profileError } = await supabase.from('profiles')
      .update({ enrolled_courses: updatedUser.enrolledCourses })
      .eq('email', currentUser.email)
      .select('id')
      .maybeSingle();
    if (profileError || !updatedProfile) throw new Error(`Could not save your enrollment: ${profileError?.message || 'Your profile was not found.'}`);

    const { error: transactionError } = await supabase.from('transactions').insert([{
      id: newTxn.id,
      user_name: newTxn.userName,
      user_email: newTxn.userEmail,
      course_title: newTxn.courseTitle,
      amount: newTxn.amount,
      method: newTxn.method,
      status: newTxn.status
    }]);
    if (transactionError) {
      await supabase.from('profiles').update({ enrolled_courses: previousEnrollments }).eq('email', currentUser.email);
      throw new Error(`Enrollment was not completed because its record could not be saved: ${transactionError.message}`);
    }

    setCurrentUser(updatedUser);
    setTransactions(previous => [newTxn, ...previous]);
    await fetchData();
    return true;
  };

  const userEnrolledIds = currentUser?.enrolledCourses || [];

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-sans">

      {/* Navigation Header */}
      <Navbar
        currentUser={currentUser}
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        openAuthModal={handleOpenAuthModal}
        logout={handleLogout}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={handleToggleMobileMenu}
        companyInfo={companyInfo}
      />

      {/* Main Page Content */}
      <main className="flex-1">
        {activeTab === 'home' && (
          <>
            <Hero
              setActiveTab={handleTabChange}
              onOpenAuthModal={handleOpenAuthModal}
              companyInfo={companyInfo}
              courses={courses}
              internships={internships}
              users={users}
              transactions={transactions}
            />
            
            <CourseExplorer
              courses={courses}
              onSelectCourse={handleSelectCourse}
              onEnrollCourse={handleEnrollTrigger}
              userEnrolledIds={userEnrolledIds}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              onNavigateToAdmin={() => handleTabChange('admin')}
            />

            <HomeSections
              faqs={faqs}
              internships={internships}
              companyInfo={companyInfo}
              setActiveTab={handleTabChange}
              currentUser={currentUser}
              onOpenAuthModal={handleOpenAuthModal}
              onEnrollCourse={handleEnrollTrigger}
            />

            {/* Testimonials */}
            {TESTIMONIALS && TESTIMONIALS.length > 0 && (
              <section className="py-16 bg-slate-50 border-t border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="text-center mb-12">
                    <h2 className="text-3xl font-extrabold text-slate-900 font-heading">Placement & Career Success Stories</h2>
                    <p className="text-slate-600 text-sm mt-1 font-medium">Read how our graduates cracked high-paying tech roles</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {TESTIMONIALS.map((item) => (
                      <div key={item.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                        <p className="text-xs text-slate-600 italic leading-relaxed font-normal">"{item.quote}"</p>
                        
                        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                          <img src={assetUrl(item.image)} alt={item.name} className="w-10 h-10 rounded-full object-cover border border-sky-200" />
                          <div>
                            <p className="text-xs font-bold text-slate-900">{item.name}</p>
                            <p className="text-[10px] text-slate-500">{item.role}</p>
                            <span className="text-[10px] font-extrabold text-emerald-700">{item.package}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </>
        )}

        {activeTab === 'courses' && (
          <CourseExplorer
            courses={courses}
            onSelectCourse={handleSelectCourse}
            onEnrollCourse={handleEnrollTrigger}
            userEnrolledIds={userEnrolledIds}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            onNavigateToAdmin={() => handleTabChange('admin')}
          />
        )}

        {activeTab === 'internships' && (
          <InternshipSection
            companyInfo={companyInfo}
            internships={internships}
            currentUser={currentUser}
            onOpenAuthModal={handleOpenAuthModal}
            onNavigateToAdmin={() => handleTabChange('admin')}
          />
        )}

        {activeTab === 'verify' && (
          <CertificateVerifier verifiedCertificates={verifiedCertificates} initialSearchId={certificateSearchId} />
        )}

        {activeTab === 'about' && (
          <AboutSection companyInfo={companyInfo} />
        )}

        {activeTab === 'dashboard' && (
          <StudentDashboard
            currentUser={currentUser}
            courses={courses}
            internships={internships}
            userTransactions={transactions.filter(t => t.userEmail?.toLowerCase() === currentUser?.email?.toLowerCase())}
            verifiedCertificates={verifiedCertificates}
            companyInfo={companyInfo}
            onSelectCourse={handleSelectCourse}
            onEnrollCourse={handleEnrollTrigger}
            userEnrolledIds={userEnrolledIds}
            onViewCertificate={handleViewCertificate}
            onRefresh={fetchData}
            dbStatus={dbStatus}
          />
        )}

        {activeTab === 'admin' && currentUser?.role === 'admin' && (
          <AdminDashboard
            courses={courses}
            internships={internships}
            users={users}
            transactions={transactions}
            companyInfo={companyInfo}
            faqs={faqs}
            refreshData={fetchData}
            dbStatus={dbStatus}
          />
        )}
      </main>

      {/* Footer */}
      <Footer companyInfo={companyInfo} setActiveTab={handleTabChange} />

      {/* Course Detail Modal */}
      {detailCourse && (
        <CourseDetailModal
          course={detailCourse}
          onClose={() => setDetailCourse(null)}
          onEnroll={handleEnrollTrigger}
          isEnrolled={userEnrolledIds.includes(detailCourse.id)}
        />
      )}

      {/* Payment Gateway Modal */}
      {paymentCourse && (
        <PaymentModal
          course={paymentCourse}
          currentUser={currentUser}
          onClose={() => setPaymentCourse(null)}
          onPaymentSuccess={handlePaymentSuccess}
          companyInfo={companyInfo}
        />
      )}

      {/* Auth Modal */}
      {authModal.isOpen && (
        <AuthModal
          initialMode={authModal.mode}
          onClose={() => setAuthModal({ isOpen: false, mode: 'login' })}
          onLoginSuccess={handleLogin}
          onRegisterSuccess={handleRegister}
        />
      )}

    </div>
  );
}
