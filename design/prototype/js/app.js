(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- ENGLISH / ARABIC ---------- */
let LANG='en';try{LANG=localStorage.getItem('kc-lang')==='ar'?'ar':'en'}catch(e){}
const AR={"Find Jobs": "ابحث عن وظيفة", "Career Solutions": "الحلول المهنية", "Companies": "الشركات", "Career Advice": "نصائح مهنية", "For Employers": "لأصحاب العمل", "Sign in": "تسجيل الدخول", "Upload CV": "ارفع سيرتك الذاتية", "Home": "الرئيسية", "My Dashboard": "لوحتي", "About": "من نحن", "Contact": "تواصل معنا", "Compare all five services": "قارن الخدمات الخمس", "Khaleej Careers home": "الصفحة الرئيسية لخليج كارييرز", "Primary": "القائمة الرئيسية", "Open menu": "فتح القائمة", "Close menu": "إغلاق القائمة", "Khaleej Careers": "خليج كارييرز", "Footer": "تذييل الصفحة", "Copy": "نسخ", "Copied": "تم النسخ", "Selected. Press Ctrl+C to copy": "تم التحديد. اضغط Ctrl+C للنسخ", "Close": "إغلاق", "→": "←", "←": "→", "Resume Writing": "كتابة السيرة الذاتية", "LinkedIn Optimization": "تحسين ملف لينكدإن", "Interview Preparation": "التحضير للمقابلات", "Career Navigator": "المرشد المهني", "Leadership Aid": "دعم القيادات", "Positioned. Polished. Reviewed by recruiters who hire across the GCC.": "مصاغة بعناية ومراجعة من مسؤولي توظيف يعملون في دول الخليج.", "A profile that surfaces in the right searches, at the right time.": "ملف يظهر في عمليات البحث الصحيحة، في الوقت المناسب.", "Walk into the room with a clear narrative and a stronger presence.": "ادخل المقابلة بقصة واضحة وحضور أقوى.", "Stop applying. Start being found by the right people.": "توقف عن التقديم العشوائي، ودع الأشخاص المناسبين يجدونك.", "An end-to-end positioning programme for senior & C-suite professionals.": "برنامج متكامل لتعزيز حضور كبار المهنيين وأعضاء الإدارة العليا.", "Find the right opportunities,": "اعثر على الفرص المناسبة،", "not just job listings.": "لا مجرد إعلانات وظائف.", "Find the right opportunities, not just job listings.": "اعثر على الفرص المناسبة، لا مجرد إعلانات وظائف.", "All GCC": "كل الخليج", "Search jobs": "ابحث عن وظائف", "Job title, skill or company": "الوظيفة أو المهارة أو الشركة", "Job, skill or company": "وظيفة أو مهارة أو شركة", "Location": "الموقع", "Scroll down": "مرر للأسفل", "Abu Dhabi": "أبوظبي", "Doha": "الدوحة", "Dubai": "دبي", "Jeddah": "جدة", "Kuwait": "الكويت", "Manama": "المنامة", "Muscat": "مسقط", "Riyadh": "الرياض", "Saudi Arabia": "السعودية", "UAE": "الإمارات", "KSA": "السعودية", "Qatar": "قطر", "Oman": "عُمان", "Bahrain": "البحرين", "Kuwait City": "مدينة الكويت", "GCC": "الخليج", "Wherever you are in your career": "أينما كنت في مسيرتك المهنية", "From a first job to the boardroom, every role is matched to the level it is meant for.": "من الوظيفة الأولى إلى مجلس الإدارة، كل وظيفة مطابقة للمستوى المناسب لها.", "0 to 3 years": "من 0 إلى 3 سنوات", "Entry level": "مبتدئ", "Graduates and early-career professionals taking their first step in the Gulf.": "خريجون ومهنيون في بداية مسيرتهم يخطون أولى خطواتهم في الخليج.", "Staff nurse · Graduate engineer · Junior accountant": "ممرض · مهندس حديث التخرج · محاسب مبتدئ", "Browse entry level roles": "تصفح وظائف المبتدئين", "3 to 8 years": "من 3 إلى 8 سنوات", "Mid level": "متوسط الخبرة", "Specialists ready for more scope, a bigger team or a new country.": "متخصصون مستعدون لنطاق أوسع أو فريق أكبر أو بلد جديد.", "Specialist · Manager · Team lead": "أخصائي · مدير · قائد فريق", "Browse mid level roles": "تصفح وظائف الخبرة المتوسطة", "8 to 15 years": "من 8 إلى 15 سنة", "Senior": "خبرة عالية", "Heads of function and directors moving into regional roles.": "رؤساء أقسام ومديرون ينتقلون إلى أدوار إقليمية.", "Director · Head of department · VP": "مدير · رئيس قسم · نائب رئيس", "Browse senior roles": "تصفح الوظائف العليا", "15+ years": "أكثر من 15 سنة", "Leadership": "القيادة", "Executives and board-level leaders, often hired through confidential searches.": "تنفيذيون وقادة على مستوى مجالس الإدارة، يُعيَّنون غالباً عبر بحث سري.", "CEO · CFO · Chief HR Officer": "الرئيس التنفيذي · المدير المالي · مدير الموارد البشرية", "Browse leadership roles": "تصفح الوظائف القيادية", "Entry-Level": "مبتدئ", "Mid-Level": "متوسط الخبرة", "Mid-level": "متوسط الخبرة", "Senior Management": "إدارة عليا", "Your profile": "ملفك الشخصي", "One profile.": "ملف واحد.", "Every application.": "لكل طلب توظيف.", "Fill in your details once.": "أدخل بياناتك مرة واحدة.", "Apply to any role in one click.": "قدّم على أي وظيفة بنقرة واحدة.", "Follow every application, from applied to interview.": "تابع كل طلب، من التقديم حتى المقابلة.", "Hear about new roles first.": "كن أول من يعرف بالوظائف الجديدة.", "Create your profile": "أنشئ ملفك الشخصي", "A professional at her desk, the person behind one profile": "مهنية على مكتبها، الشخص وراء ملف واحد", "Latest roles": "أحدث الوظائف", "All": "الكل", "/ month": "/ شهرياً", "Confidential employer": "جهة توظيف سرية", "On request": "عند الطلب", "Posted now": "نُشرت الآن", "Posted today": "نُشرت اليوم", "View all roles": "عرض كل الوظائف", "Career services": "الخدمات المهنية", "Compare all": "قارن الكل", "Anyone applying in the next 3 months": "لمن يخطط للتقديم خلال 3 أشهر", "ATS-aligned keyword mapping for your target industry": "كلمات مفتاحية متوافقة مع أنظمة التوظيف الآلية لقطاعك", "Reviewed by senior recruiters across GCC & Middle East": "مراجعة من كبار مسؤولي التوظيف في الخليج والشرق الأوسط", "Achievement-led structure based on real hiring patterns": "هيكل يبرز الإنجازات مبني على أنماط توظيف حقيقية", "Two rounds of refinement included": "جولتان من التعديل مشمولتان", "One-time · 5 working days": "دفعة واحدة · 5 أيام عمل", "View Resume Writing": "عرض كتابة السيرة الذاتية", "Passive candidates who want to be found": "للمرشحين الذين يريدون أن يجدهم أصحاب العمل", "SEO-driven keyword & headline mapping": "عنوان وكلمات مفتاحية محسّنة للبحث", "Aligned to LinkedIn's recruiter-search ranking signals": "متوافق مع معايير ترتيب البحث لدى مسؤولي التوظيف في لينكدإن", "Repositioned summary, experience & skills sections": "إعادة صياغة النبذة والخبرات والمهارات", "Built around current GCC hiring patterns": "مبني على أنماط التوظيف الحالية في الخليج", "View LinkedIn Optimization": "عرض تحسين ملف لينكدإن", "Candidates with an interview booked": "للمرشحين الذين لديهم مقابلة محددة", "Structured sessions modelled on real leadership interviews": "جلسات منظمة تحاكي مقابلات قيادية حقيقية", "Sharpened narrative around impact and decision-making": "قصة أوضح حول أثرك وقراراتك", "Strategies for handling stakeholder & board-level conversations": "استراتيجيات للتعامل مع أصحاب المصلحة ومجالس الإدارة", "Personalised feedback and replay drills": "ملاحظات شخصية وتمارين مسجلة", "One-time · 1 to 2 weeks": "دفعة واحدة · أسبوع إلى أسبوعين", "View Interview Preparation": "عرض التحضير للمقابلات", "Professionals ready to move in 3–6 months": "لمهنيين مستعدين للانتقال خلال 3 إلى 6 أشهر", "Profile positioned across 80+ job portals & recruiter networks": "عرض ملفك في أكثر من 80 بوابة توظيف وشبكة توظيف", "Direct connections with decision-makers and headhunters": "تواصل مباشر مع صناع القرار وشركات البحث عن الكفاءات", "Access to hidden job market and confidential mandates": "الوصول إلى سوق الوظائف غير المعلنة والتكليفات السرية", "AI-driven application targeting, ~90% competition reduction": "استهداف ذكي للتقديم يقلل المنافسة بنحو 90%", "One-time · 3 to 6 months": "دفعة واحدة · 3 إلى 6 أشهر", "View Career Navigator": "عرض المرشد المهني", "For senior and C-suite leaders": "لكبار القادة والإدارة العليا", "Multiple resume versions across functions & geographies": "نسخ متعددة من السيرة الذاتية حسب المجال والبلد", "Executive-level LinkedIn SEO optimization": "تحسين تنفيذي لملف لينكدإن", "Career Navigator + dedicated headhunter access": "المرشد المهني مع وصول مخصص لشركات البحث عن الكفاءات", "Personal brand & narrative positioning for hidden leadership roles": "بناء العلامة الشخصية والقصة المهنية للوظائف القيادية غير المعلنة", "One-time · Programme, 3 months": "دفعة واحدة · برنامج لمدة 3 أشهر", "View Leadership Aid": "عرض دعم القيادات", "Hiring in the Gulf?": "توظّف في الخليج؟", "Post a role, search candidates by level and country, and track every applicant in one place.": "انشر وظيفة، وابحث عن المرشحين حسب المستوى والبلد، وتابع كل متقدم في مكان واحد.", "Post a job": "انشر وظيفة", "See employer plans": "باقات أصحاب العمل", "Jobs and career services across the UAE, Saudi Arabia, Qatar, Oman, Bahrain and Kuwait.": "وظائف وخدمات مهنية في الإمارات والسعودية وقطر وعُمان والبحرين والكويت.", "Job seekers": "الباحثون عن عمل", "Find jobs": "ابحث عن وظائف", "Create profile": "أنشئ ملفاً", "Career advice": "نصائح مهنية", "Career solutions": "الحلول المهنية", "Employers": "أصحاب العمل", "Search candidates": "ابحث عن مرشحين", "Plans": "الباقات", "Company": "الشركة", "About us": "من نحن", "Complaints": "الشكاوى", "Khaleej Careers never charges candidates for job offers. If anyone asks you to pay for a job,": "لا تتقاضى خليج كارييرز أي رسوم من المرشحين مقابل عروض العمل. إذا طلب منك أحد دفع مال مقابل وظيفة،", "report it to us": "أبلغنا", "Copyright © 2026 Khaleej Careers. All rights reserved.": "© 2026 خليج كارييرز. جميع الحقوق محفوظة.", "Privacy Policy": "سياسة الخصوصية", "Terms of Use": "شروط الاستخدام", "Terms & Conditions": "الشروط والأحكام", "Curated roles across the GCC": "وظائف مختارة في دول الخليج", "Roles at every level across the UAE, Saudi Arabia, Qatar, Oman, Bahrain and Kuwait. Some employers stay confidential until shortlist, positioned for the candidates we represent.": "وظائف بكل المستويات في الإمارات والسعودية وقطر وعُمان والبحرين والكويت. بعض جهات التوظيف تبقى سرية حتى مرحلة القائمة المختصرة.", "Search": "بحث", "Filters": "الفلاتر", "Level": "المستوى", "Function": "المجال", "Engineering": "الهندسة", "Finance": "المالية", "Healthcare": "الرعاية الصحية", "Human Resources": "الموارد البشرية", "Marketing": "التسويق", "Operations": "العمليات", "Sales & Service": "المبيعات والخدمة", "Strategy": "الاستراتيجية", "Supply Chain": "سلاسل الإمداد", "Technology": "التقنية", "General Management": "الإدارة العامة", "Work mode": "نمط العمل", "On-site": "من المقر", "Hybrid": "هجين", "Remote": "عن بُعد", "Job type": "نوع الوظيفة", "Full-time": "دوام كامل", "Contract": "عقد", "Industry": "القطاع", "Banking & Finance": "البنوك والمالية", "Conglomerate": "مجموعة شركات", "Education": "التعليم", "Energy": "الطاقة", "Government": "الحكومة", "Logistics": "الخدمات اللوجستية", "Real Estate": "العقارات", "Retail": "التجزئة", "Package": "الراتب", "Package band shown": "نطاق الراتب ظاهر", "Clear all filters": "مسح كل الفلاتر", "Fill in your details once. Apply to any role in one click.": "أدخل بياناتك مرة واحدة، وقدّم على أي وظيفة بنقرة واحدة.", "Create a free profile with your CV, notice period and target markets, and every application after that takes a single tap.": "أنشئ ملفاً مجانياً بسيرتك وفترة الإشعار والأسواق المستهدفة، وبعدها يصبح كل تقديم بلمسة واحدة.", "Create free profile": "أنشئ ملفاً مجانياً", "roles": "وظيفة", "Create job alert": "أنشئ تنبيه وظائف", "Newest first": "الأحدث أولاً", "Seniority": "الأقدمية", "Yesterday": "أمس", "per month": "شهرياً", "Apply via Concierge": "قدّم عبر المستشار", "Apply in 1 click": "قدّم بنقرة واحدة", "Applied ✓": "تم التقديم ✓", "Confidential · Recruiter engaged": "سري · عبر جهة توظيف", "Roles and employers are from your current job board (24 shown of 1,030). Package bands and dates are sample data.": "الوظائف وجهات التوظيف من لوحة الوظائف الحالية. نطاقات الرواتب والتواريخ بيانات تجريبية.", "Search by title, company, city or function": "ابحث بالمسمى أو الشركة أو المدينة أو المجال", "Close filters": "إغلاق الفلاتر", "Sort": "ترتيب", "Previous page": "الصفحة السابقة", "Next page": "الصفحة التالية", "Job alert created. You will get matching roles daily by email.": "تم إنشاء التنبيه. ستصلك الوظائف المطابقة يومياً بالبريد.", "You already applied to this role": "لقد قدّمت على هذه الوظيفة مسبقاً", "Add your CV to continue": "أضف سيرتك الذاتية للمتابعة", "Alert added": "تمت إضافة التنبيه", "You can keep up to 5 alerts. Delete one to add another.": "يمكنك الاحتفاظ بـ 5 تنبيهات كحد أقصى. احذف واحداً لإضافة آخر.", "Saved": "محفوظة", "Save role": "حفظ الوظيفة", "Role saved": "تم حفظ الوظيفة", "Removed from saved": "أزيلت من المحفوظات", "Chief Financial Officer": "المدير المالي", "Chief Operating Officer": "مدير العمليات التنفيذي", "Country Head – HR": "رئيس الموارد البشرية في الدولة", "Country Head – Marketing": "رئيس التسويق في الدولة", "Customer Experience Executive": "أخصائي تجربة العملاء", "Director – Operations": "مدير العمليات", "Graduate Engineer Trainee": "مهندس متدرب حديث التخرج", "HR Coordinator": "منسق موارد بشرية", "Head of Department – Marketing": "رئيس قسم التسويق", "Head of Department – Strategy": "رئيس قسم الاستراتيجية", "Junior Accountant": "محاسب مبتدئ", "Lead Specialist – Marketing": "أخصائي تسويق أول", "Managing Director – Strategy": "العضو المنتدب – الاستراتيجية", "Managing Director – Supply Chain": "العضو المنتدب – سلاسل الإمداد", "SVP – HR": "نائب الرئيس الأول للموارد البشرية", "Sales Executive": "مسؤول مبيعات", "Senior Director – HR": "مدير أول – الموارد البشرية", "Senior Director – Marketing": "مدير أول – التسويق", "Senior Director – Strategy": "مدير أول – الاستراتيجية", "Senior Director – Technology": "مدير أول – التقنية", "Senior Manager – Marketing": "مدير تسويق أول", "Senior Manager – Strategy": "مدير استراتيجية أول", "Staff Nurse – ICU": "ممرض – العناية المركزة", "VP – HR": "نائب الرئيس للموارد البشرية", "VP – Marketing": "نائب الرئيس للتسويق", "Head of HR": "رئيس الموارد البشرية", "HR Director": "مدير الموارد البشرية", "Chief Financial Officer roles": "وظائف المدير المالي", "Five services. One strategic objective.": "خمس خدمات. هدف استراتيجي واحد.", "Each engagement is built around positioning, visibility and access, not volume. Delivered by talent-acquisition experts who hire across the GCC.": "كل خدمة مبنية على التموضع والظهور والوصول، لا على الكم. يقدمها خبراء استقطاب يوظفون في الخليج.", "Recruiter compatible and ATS friendly. Reviewed by TA experts who hire across the GCC.": "متوافقة مع مسؤولي التوظيف وأنظمة التوظيف الآلية، ومراجعة من خبراء استقطاب في الخليج.", "Details →": "التفاصيل ←", "Details": "التفاصيل", "An SEO-led profile that surfaces in the right recruiter searches and positions you at the top.": "ملف محسّن للبحث يظهر في نتائج مسؤولي التوظيف ويضعك في المقدمة.", "Stop applying. Start positioning yourself with the right connections and references.": "توقف عن التقديم العشوائي، وابدأ بتموضعك عبر العلاقات والمراجع الصحيحة.", "For leaders · Senior & C-suite": "للقادة · الإدارة العليا", "An end-to-end positioning programme for senior & C-suite professionals. It is not a transactional service.": "برنامج متكامل لتعزيز حضور كبار المهنيين والإدارة العليا، وليس خدمة لمرة واحدة.", "One-time investment, inclusive of all taxes": "استثمار لمرة واحدة، شامل كل الضرائب", "Explore the programme": "اكتشف البرنامج", "Not sure which one?": "لست متأكداً أيها يناسبك؟", "Two questions, one recommendation.": "سؤالان، وتوصية واحدة.", "Your experience": "خبرتك", "0–4 yrs": "0–4 سنوات", "4–8 yrs": "4–8 سنوات", "8–15 yrs": "8–15 سنة", "15+ yrs": "+15 سنة", "What do you need most?": "ما الذي تحتاجه أكثر؟", "A stronger CV": "سيرة ذاتية أقوى", "To be found on LinkedIn": "أن يجدوني على لينكدإن", "To prepare for an interview": "التحضير لمقابلة", "Access to hidden roles": "الوصول إلى الوظائف غير المعلنة", "A complete senior move": "انتقال قيادي متكامل", "Recommended for you": "موصى به لك", "View Career Navigator →": "عرض المرشد المهني ←", "Compare side by side": "قارن جنباً إلى جنب", "Best for": "الأنسب لـ", "Directors, VPs and C-suite": "المديرون ونواب الرئيس والإدارة العليا", "Resume rewrite": "إعادة كتابة السيرة", "Multiple versions": "نسخ متعددة", "LinkedIn optimisation": "تحسين لينكدإن", "Executive level": "مستوى تنفيذي", "Interview coaching": "تدريب على المقابلات", "Recruiter & headhunter access": "الوصول لمسؤولي التوظيف", "Dedicated": "مخصص", "Hidden job market": "سوق الوظائف غير المعلنة", "Personal brand & narrative": "العلامة الشخصية والقصة المهنية", "Price": "السعر", "Your resume is often the first thing a recruiter sees, and it usually decides whether you move forward. With hundreds of applications for a single role, your CV has to clearly position you for the job you are targeting.": "غالباً ما تكون سيرتك الذاتية أول ما يراه مسؤول التوظيف، وهي التي تحدد إن كنت ستتقدم. مع مئات الطلبات للوظيفة الواحدة، يجب أن تقدّمك سيرتك بوضوح للوظيفة التي تستهدفها.", "Each document is aligned to your target industry, built with the right keywords to pass applicant tracking systems, and reviewed by senior recruiters across the GCC and Middle East.": "كل مستند يُكتب ليناسب قطاعك المستهدف، بالكلمات المفتاحية الصحيحة لاجتياز أنظمة التوظيف الآلية، ويراجعه كبار مسؤولي التوظيف في الخليج والشرق الأوسط.", "What's included": "ما الذي تتضمنه", "How it works": "كيف تعمل", "Intake": "البداية", "Share your current CV and target roles": "شارك سيرتك الحالية والوظائف المستهدفة", "Strategy call": "مكالمة تخطيط", "30 minutes with your writer": "30 دقيقة مع الكاتب", "First draft": "المسودة الأولى", "Delivered in 5 working days": "تُسلَّم خلال 5 أيام عمل", "Refine": "التحسين", "Two rounds of edits until it is right": "جولتان من التعديل حتى تصبح مثالية", "Questions": "أسئلة شائعة", "How long does it take?": "كم تستغرق؟", "Most clients receive their first deliverable within 5 working days of the intake.": "يستلم معظم العملاء أول مخرجات خلال 5 أيام عمل من البداية.", "Who works on my profile?": "من يعمل على ملفي؟", "A consultant with talent-acquisition experience in the GCC, with review from senior recruiters who hire in the region.": "مستشار ذو خبرة في الاستقطاب في الخليج، مع مراجعة من كبار مسؤولي التوظيف في المنطقة.", "Is my search kept confidential?": "هل يبقى بحثي سرياً؟", "Yes. We never share your details with an employer or recruiter without your approval.": "نعم. لا نشارك بياناتك مع أي جهة توظيف دون موافقتك.", "What if I am not satisfied?": "ماذا لو لم أكن راضياً؟", "Refinement rounds are included. If something still is not right, talk to us and we will make it right.": "جولات التعديل مشمولة. وإن بقي شيء غير مناسب، تواصل معنا وسنصلحه.", "\"How it works\" timings and FAQ answers are sample content for this concept.": "الأوقات والإجابات في هذا القسم محتوى تجريبي لهذا التصميم.", "Select your experience": "اختر سنوات خبرتك", "one-time": "دفعة واحدة", "Inclusive of all taxes": "شامل كل الضرائب", "Buy now": "اشترِ الآن", "100% safe and secure payments with Khaleej Careers": "مدفوعات آمنة 100% مع خليج كارييرز", "← Previous": "→ السابق", "Next →": "التالي ←", "LinkedIn is where GCC recruiters search first. This is a full repositioning of your profile, built on keyword mapping aligned to how recruiters in the region actually search.": "لينكدإن هو أول مكان يبحث فيه مسؤولو التوظيف في الخليج. هذه إعادة صياغة كاملة لملفك، مبنية على الكلمات التي يبحث بها مسؤولو التوظيف فعلاً.", "We refine every section against recruiter search behaviour and ranking signals, so the right people find you before a role is ever advertised.": "نحسّن كل قسم وفق سلوك البحث ومعايير الترتيب، ليجدك الأشخاص المناسبون قبل الإعلان عن الوظيفة.", "Audit": "التقييم", "We review your profile and visibility": "نراجع ملفك ومدى ظهوره", "Keyword map": "الكلمات المفتاحية", "Terms recruiters use for your roles": "الكلمات التي يستخدمها مسؤولو التوظيف لوظائفك", "Rewrite": "إعادة الكتابة", "Headline, About, experience, skills": "العنوان والنبذة والخبرات والمهارات", "Go live": "النشر", "We guide you through publishing": "نرشدك خلال النشر", "Built for senior and leadership candidates. Structured sessions are modelled on real leadership-level hiring scenarios across the region.": "مصمم للمرشحين للمناصب العليا والقيادية، بجلسات منظمة تحاكي سيناريوهات توظيف قيادية حقيقية في المنطقة.", "We focus on positioning your impact, handling strategic and stakeholder questions, and walking in with a story the panel remembers.": "نركز على إبراز أثرك، والتعامل مع الأسئلة الاستراتيجية، والدخول بقصة تتذكرها لجنة المقابلة.", "Brief": "الإيجاز", "Tell us the role and the panel": "أخبرنا عن الوظيفة ولجنة المقابلة", "Narrative": "القصة", "Build your career story": "ابنِ قصتك المهنية", "Mock sessions": "جلسات تجريبية", "Realistic panel simulations": "محاكاة واقعية للجنة المقابلة", "Feedback": "الملاحظات", "Recorded replay with notes": "تسجيل مع ملاحظات", "The senior job market does not run on applications alone. The right opportunities surface through positioning, visibility and introductions. We position your profile across 80+ job portals and recruiter networks and connect you to decision-makers.": "سوق الوظائف العليا لا يعتمد على التقديم وحده. الفرص المناسبة تأتي عبر التموضع والظهور والتعارف. نعرض ملفك في أكثر من 80 بوابة وشبكة توظيف ونربطك بصناع القرار.", "Through AI-driven application targeting and deliberate outreach, we place your profile in front of the people who drive hiring decisions across the GCC. Career Navigator is a positioning service, not a placement guarantee.": "عبر استهداف ذكي وتواصل مدروس، نضع ملفك أمام من يتخذون قرارات التوظيف في الخليج. المرشد المهني خدمة تموضع وليس ضماناً للتوظيف.", "Positioning": "التموضع", "Profile and target list agreed": "الاتفاق على الملف وقائمة الأهداف", "Distribution": "النشر", "Placed across 80+ portals and networks": "عرض في أكثر من 80 بوابة وشبكة", "Introductions": "التعارف", "Decision-makers and headhunters": "صناع القرار وشركات البحث عن الكفاءات", "Tracking": "المتابعة", "Weekly update on every lead": "تحديث أسبوعي لكل فرصة", "Leadership Aid is a full positioning programme, not a transactional service. It brings together resume strategy, LinkedIn optimisation, executive branding, Career Navigator and direct headhunter access.": "دعم القيادات برنامج تموضع متكامل وليس خدمة لمرة واحدة. يجمع استراتيجية السيرة الذاتية وتحسين لينكدإن والعلامة التنفيذية والمرشد المهني والوصول المباشر لشركات البحث عن الكفاءات.", "You receive multiple resume versions and executive-level profile work aimed at senior search firms across the GCC and Middle East, with one advisor running the programme end to end.": "تحصل على نسخ متعددة من سيرتك وعمل تنفيذي على ملفك موجه لشركات البحث في الخليج والشرق الأوسط، مع مستشار واحد يدير البرنامج من البداية للنهاية.", "Discovery": "الاستكشاف", "Confidential session with your advisor": "جلسة سرية مع مستشارك", "Resumes, LinkedIn and narrative": "السير الذاتية ولينكدإن والقصة", "Access": "الوصول", "Headhunter and decision-maker introductions": "تعارف مع شركات البحث وصناع القرار", "Support": "الدعم", "Through offer and negotiation": "حتى العرض والتفاوض", "Most clients receive their first deliverable within 5 working days of the intake. Leadership Aid runs over 8–12 weeks with your advisor.": "يستلم معظم العملاء أول مخرجات خلال 5 أيام عمل. ويمتد دعم القيادات من 8 إلى 12 أسبوعاً مع مستشارك.", "For leaders": "للقادة", "One-time investment": "استثمار لمرة واحدة", "Book a confidential call": "احجز مكالمة سرية", "Book a call": "احجز مكالمة", "Built around people who take their careers seriously.": "منصة لمن يأخذون مسيرتهم المهنية بجدية.", "Khaleej Careers was founded in 2021 to support people who are serious about building and growing their careers. What started as a small initiative has grown into a trusted career support platform, working with professionals across the GCC and the wider Middle East.": "تأسست خليج كارييرز عام 2021 لدعم الجادين في بناء مسيرتهم المهنية وتطويرها. ما بدأ كمبادرة صغيرة أصبح منصة موثوقة للدعم المهني تعمل مع المهنيين في الخليج والشرق الأوسط.", "We work with people at different stages. Some are just starting out, some are looking for a change, and others are stepping into senior roles. Wherever someone stands, we give clear and honest support that fits where they are.": "نعمل مع أشخاص في مراحل مختلفة؛ منهم من يبدأ للتو، ومنهم من يبحث عن تغيير، ومنهم من ينتقل إلى مناصب عليا. أينما كان الشخص، نقدم دعماً واضحاً وصادقاً يناسب مرحلته.", "Everything we do is practical and personal. We refine resumes, improve LinkedIn profiles, manage applications and prepare candidates for interviews.": "كل ما نقدمه عملي وشخصي: نحسّن السير الذاتية وملفات لينكدإن، وندير الطلبات، ونجهز المرشحين للمقابلات.", "Founded": "التأسيس", "MENA": "الشرق الأوسط", "Region focus": "المنطقة", "Senior+": "المناصب العليا", "Specialisation": "التخصص", "Honest support": "دعم صادق", "We tell you where you stand, including when a role is not the right fit.": "نخبرك بموقعك بوضوح، حتى عندما لا تناسبك الوظيفة.", "Positioning over volume": "التموضع قبل الكم", "Fewer, better applications in front of the people who decide.": "طلبات أقل وأفضل أمام أصحاب القرار.", "Discretion by default": "السرية أولاً", "Your search stays confidential until you choose otherwise.": "يبقى بحثك سرياً حتى تقرر غير ذلك.", "The three principles are suggested copy for this concept.": "المبادئ الثلاثة نص مقترح لهذا التصميم.", "A support system for your next step.": "منظومة دعم لخطوتك التالية.", "Upload your CV": "ارفع سيرتك الذاتية", "Talk to us": "تحدث إلينا", "Talk to our team": "تحدث إلى فريقنا", "Questions about a role, a service or your search. We usually reply within one working day.": "أسئلة عن وظيفة أو خدمة أو بحثك؟ نرد عادة خلال يوم عمل واحد.", "Email": "البريد الإلكتروني", "Phone": "الهاتف", "Region": "المنطقة", "GCC · Middle East": "الخليج · الشرق الأوسط", "Name": "الاسم", "Enter your name": "أدخل اسمك", "Enter a valid email": "أدخل بريداً إلكترونياً صحيحاً", "(optional)": "(اختياري)", "How can we help?": "كيف نساعدك؟", "A job I saw": "وظيفة رأيتها", "Choosing a service": "اختيار خدمة", "Something else": "أمر آخر", "Message": "الرسالة", "Write a short message": "اكتب رسالة قصيرة", "Send message": "أرسل الرسالة", "Message sent. We'll reply within one working day.": "تم الإرسال. سنرد خلال يوم عمل واحد.", "Share your profile once. We capture your experience, role focus and target geography, then match you to the right mandates.": "شارك ملفك مرة واحدة. نسجل خبرتك ومجالك والمنطقة المستهدفة، ثم نطابقك مع الفرص المناسبة.", "Your CV": "سيرتك الذاتية", "Role focus": "المجال المستهدف", "Done": "تم", "Drop your CV here or browse": "أسقط سيرتك هنا أو تصفح", "PDF or Word, up to 10 MB": "PDF أو Word، حتى 10 ميجابايت", "Full name": "الاسم الكامل", "Private. Never shared without your approval.": "خاص. لا يُشارك دون موافقتك.", "Continue →": "متابعة ←", "Continue": "متابعة", "Notice period": "فترة الإشعار", "Immediately": "فوراً", "1 month": "شهر واحد", "2 months": "شهران", "3 months": "3 أشهر", "Open to all GCC": "منفتح على كل دول الخليج", "Target market": "السوق المستهدف", "Welcome back": "مرحباً بعودتك", "Sign in to apply in one click.": "سجّل الدخول للتقديم بنقرة واحدة.", "Your CV and details are saved for every application": "سيرتك وبياناتك محفوظة لكل طلب", "Track every application and concierge update in one place": "تابع كل طلب وتحديثات المستشار في مكان واحد", "Get matched to confidential mandates before they are advertised": "تُطابَق مع الوظائف السرية قبل الإعلان عنها", "Continue with LinkedIn": "المتابعة عبر لينكدإن", "Continue with Google": "المتابعة عبر Google", "or with email": "أو بالبريد الإلكتروني", "Enter a valid email, like you@company.com": "أدخل بريداً صحيحاً مثل you@company.com", "Send me a sign-in link": "أرسل لي رابط الدخول", "No password needed. We email you a secure link.": "لا حاجة لكلمة مرور. نرسل لك رابطاً آمناً.", "Create your profile ": "أنشئ ملفك ", "Fill in your details once. Apply in one click.": "أدخل بياناتك مرة واحدة، وقدّم بنقرة واحدة.", "CV": "السيرة الذاتية", "(you can add it later)": "(يمكنك إضافتها لاحقاً)", "Drop your CV or browse": "أسقط سيرتك أو تصفح", "Free for candidates. We never share your CV without asking you first.": "مجاني للمرشحين. لا نشارك سيرتك دون إذنك.", "Create profile ": "أنشئ ملفاً ", "Create your profile.": "أنشئ ملفك.", "Companies hiring across the GCC": "شركات توظّف في دول الخليج", "Verified employers with open roles on Khaleej Careers.": "جهات توظيف موثقة لديها وظائف شاغرة على خليج كارييرز.", "Search companies": "ابحث عن شركات", "Practical guides for professionals building a career in the Gulf.": "أدلة عملية للمهنيين الذين يبنون مسيرتهم في الخليج.", "Job search": "البحث عن عمل", "CV & cover letters": "السيرة الذاتية وخطابات التقديم", "Interviews": "المقابلات", "Salary & negotiation": "الرواتب والتفاوض", "Career growth": "التطور المهني", "Working in the GCC": "العمل في الخليج", "How notice periods work across the six GCC countries": "كيف تعمل فترات الإشعار في دول الخليج الست", "What GCC recruiters look for in a senior CV": "ما الذي يبحث عنه مسؤولو التوظيف في الخليج في سيرة المناصب العليا", "Preparing for a panel interview at director level": "التحضير لمقابلة لجنة على مستوى مدير", "Understanding GCC packages: basic, housing and allowances": "فهم الرواتب في الخليج: الأساسي والسكن والبدلات", "Why most leadership roles are never advertised": "لماذا لا يُعلن عن معظم الوظائف القيادية", "Moving from country manager to regional role": "الانتقال من مدير دولة إلى دور إقليمي", "Article titles are suggestions for the content plan.": "عناوين المقالات مقترحات لخطة المحتوى.", "Hire mid-senior and leadership talent across the GCC": "وظّف الكفاءات المتوسطة والعليا والقيادية في الخليج", "Post jobs, search verified candidates and manage every applicant in one dashboard.": "انشر الوظائف، وابحث عن مرشحين موثقين، وأدر كل المتقدمين من لوحة واحدة.", "Request a demo": "اطلب عرضاً تجريبياً", "New": "جديد", "Shortlisted": "في القائمة المختصرة", "Interview": "مقابلة", "Offer": "عرض", "Resume credits": "رصيد السير الذاتية", "Post jobs": "انشر الوظائف", "Publish roles to professionals across six GCC markets. Applicants arrive in your dashboard.": "انشر وظائفك للمهنيين في أسواق الخليج الست، ويصلك المتقدمون في لوحتك.", "Search the database": "ابحث في قاعدة البيانات", "Filter candidates by role, level, location, industry and notice period. Each profile you unlock uses one credit.": "صفّ المرشحين حسب الوظيفة والمستوى والموقع والقطاع وفترة الإشعار. كل ملف تفتحه يستهلك رصيداً واحداً.", "Track applicants": "تابع المتقدمين", "Move candidates from new to shortlisted, interview and offer. Notes and history stay with each candidate.": "انقل المرشحين من جديد إلى القائمة المختصرة ثم المقابلة والعرض، مع الملاحظات والسجل لكل مرشح.", "Company page": "صفحة الشركة", "Show your company profile, culture and open roles on a branded page.": "اعرض ملف شركتك وثقافتها ووظائفها في صفحة تحمل هويتك.", "Job Posting": "نشر الوظائف", "Post a job live for 30 days": "وظيفة منشورة لمدة 30 يوماً", "Applicants in your dashboard": "المتقدمون في لوحتك", "Screening questions": "أسئلة فرز", "Edit, pause or close anytime": "عدّل أو أوقف أو أغلق في أي وقت", "Get started": "ابدأ الآن", "Resume Access": "الوصول إلى السير الذاتية", "Search the candidate database": "ابحث في قاعدة المرشحين", "500 profile unlocks (credits)": "500 رصيد لفتح الملفات", "Contact candidates by email": "تواصل مع المرشحين بالبريد", "Save searches and shortlists": "احفظ عمليات البحث والقوائم المختصرة", "Custom": "مخصصة", "Multiple recruiter logins": "حسابات متعددة لمسؤولي التوظيف", "Bulk job posting": "نشر وظائف بالجملة", "Company page and branding": "صفحة الشركة والهوية", "Dedicated account manager": "مدير حساب مخصص", "Plan prices are placeholders for Khaleej Careers to set.": "أسعار الباقات مبدئية وتحددها خليج كارييرز.", "Talk to us ": "تحدث إلينا ", "The existing privacy policy text from your current site moves here unchanged, set in the same type styles as the rest of the site for easy reading.": "يُنقل نص سياسة الخصوصية الحالي هنا دون تغيير، بنفس تنسيق بقية الموقع.", "Placeholder page in this concept.": "صفحة مؤقتة في هذا التصميم.", "The existing complaints text from your current site moves here unchanged, set in the same type styles as the rest of the site for easy reading.": "يُنقل نص الشكاوى الحالي هنا دون تغيير، بنفس تنسيق بقية الموقع.", "The existing terms of use text from your current site moves here unchanged, set in the same type styles as the rest of the site for easy reading.": "يُنقل نص شروط الاستخدام الحالي هنا دون تغيير، بنفس تنسيق بقية الموقع.", "The existing terms & conditions text from your current site moves here unchanged, set in the same type styles as the rest of the site for easy reading.": "يُنقل نص الشروط والأحكام الحالي هنا دون تغيير، بنفس تنسيق بقية الموقع.", "Posted yesterday": "نُشرت أمس", "Reports to": "يتبع لـ", "Head of Dept.": "رئيس القسم", "About the role": "عن الوظيفة", "What you'll do": "مهامك", "Lead and develop a high-performing team across multiple markets.": "قيادة فريق عالي الأداء وتطويره في عدة أسواق.", "Partner with the executive committee on major decisions and transformation programmes.": "العمل مع اللجنة التنفيذية على القرارات الكبرى وبرامج التحول.", "Build strong relationships with regulators, partners and key stakeholders in the region.": "بناء علاقات قوية مع الجهات التنظيمية والشركاء وأصحاب المصلحة في المنطقة.", "What you bring": "ما نبحث عنه", "A track record of measurable impact at a comparable scale.": "سجل من الأثر الملموس على نطاق مماثل.", "Strong executive presence and stakeholder management.": "حضور تنفيذي قوي وإدارة فعالة لأصحاب المصلحة.", "Arabic is an advantage.": "إجادة العربية ميزة إضافية.", "What happens after you apply": "ماذا يحدث بعد التقديم", "Concierge review · within 48 hours": "مراجعة المستشار · خلال 48 ساعة", "A Khaleej Careers consultant reviews your profile against the brief.": "يراجع مستشار من خليج كارييرز ملفك مقابل متطلبات الوظيفة.", "Positioning call · day 3–5": "مكالمة تموضع · اليوم 3–5", "If there's a fit, we call you to shape how you're presented.": "إن كان هناك توافق، نتصل بك لتحديد طريقة تقديمك.", "Introduction to the recruiter · week 1–2": "تقديمك لجهة التوظيف · الأسبوع 1–2", "We present you directly. Confidential roles are revealed at this stage.": "نقدمك مباشرة، وتُكشف الوظائف السرية في هذه المرحلة.", "Interviews and offer": "المقابلات والعرض", "We stay with you through interviews and negotiation. If it's not a fit, we tell you.": "نرافقك خلال المقابلات والتفاوض، وإن لم يكن هناك توافق نخبرك.", "Role description and process timings are sample content for this concept.": "وصف الوظيفة ومدد الإجراءات محتوى تجريبي لهذا التصميم.", "Monthly package": "الراتب الشهري", "Tax-free, plus allowances": "معفى من الضرائب، مع البدلات", "A dedicated consultant handles your application and replies within 48 hours.": "مستشار مخصص يتولى طلبك ويرد خلال 48 ساعة.", "Employer": "جهة التوظيف", "Similar roles": "وظائف مشابهة", "All roles →": "كل الوظائف ←", "per month, tax-free": "شهرياً، معفى من الضرائب", "Board / CEO": "مجلس الإدارة / الرئيس التنفيذي", "Team Lead": "قائد الفريق", "CEO": "الرئيس التنفيذي", "Disclosed at shortlist": "يُعلن في مرحلة القائمة المختصرة", "Package open for discussion": "الراتب قابل للنقاش", "Open for discussion": "قابل للنقاش", "Applying to more than one role?": "تقدّم لأكثر من وظيفة؟", "Sign in or create a profile and apply in one click next time.": "سجّل الدخول أو أنشئ ملفاً وقدّم بنقرة واحدة في المرة القادمة.", "First name": "الاسم الأول", "Enter your first name": "أدخل اسمك الأول", "Last name": "اسم العائلة", "Enter your last name": "أدخل اسم العائلة", "Email address": "البريد الإلكتروني", "Phone number": "رقم الهاتف", "Enter a phone number with country code": "أدخل رقم الهاتف مع رمز الدولة", "Resume": "السيرة الذاتية", "Your details go only to the Khaleej Careers concierge. We never share your CV without asking you first.": "تصل بياناتك إلى مستشار خليج كارييرز فقط، ولا نشارك سيرتك دون إذنك.", "Reply within 48 hours": "رد خلال 48 ساعة", "Submit application": "أرسل الطلب", "Notice period, current package, anything we should know": "فترة الإشعار، الراتب الحالي، أي شيء آخر نود معرفته", "Roles, alerts and updates based on your profile.": "وظائف وتنبيهات وتحديثات بناءً على ملفك.", "Matching on": "المطابقة حسب", "Edit preferences": "تعديل التفضيلات", "Profile strength": "قوة الملف", "Add notice period to reach 90%": "أضف فترة الإشعار لتصل إلى 90%", "Recruiter views": "مشاهدات مسؤولي التوظيف", "Last 30 days": "آخر 30 يوماً", "Recruiter contacts": "تواصل مسؤولي التوظيف", "2 awaiting your reply": "2 بانتظار ردك", "Applications": "الطلبات", "1 interview scheduled": "مقابلة واحدة مجدولة", "Application status": "حالة الطلبات", "Find more roles →": "ابحث عن وظائف أكثر ←", "Applied": "تم التقديم", "Viewed": "تمت المشاهدة", "Matched to your function, level and location": "مطابقة لمجالك ومستواك وموقعك", "Job alerts": "تنبيهات الوظائف", "Daily": "يومياً", "Weekly": "أسبوعياً", "App notification": "إشعار التطبيق", "Add alert": "أضف تنبيهاً", "Saved jobs": "الوظائف المحفوظة", "Get seen first by recruiters": "كن أول من يراه مسؤولو التوظيف", "Featured Profile places you at the top of recruiter searches and highlights your profile for 3 months.": "الملف المميز يضعك في أعلى نتائج بحث مسؤولي التوظيف ويبرز ملفك لمدة 3 أشهر.", "See profile boosts": "خيارات تمييز الملف", "AI CV tools": "أدوات السيرة بالذكاء الاصطناعي", "Tailor your CV to any job description, write a profile summary and draft a cover email.": "خصص سيرتك لأي وصف وظيفي، واكتب نبذة شخصية، وصِغ رسالة تقديم.", "Open CV tools": "افتح أدوات السيرة", "Delete alert": "حذف التنبيه", "Role or keyword": "الوظيفة أو كلمة مفتاحية", "Alert keyword": "كلمة التنبيه", "Frequency": "التكرار", "Send by": "الإرسال عبر", "open to GCC": "منفتح على الخليج", "All roles": "كل الوظائف", "Leadership roles": "الوظائف القيادية", "Each document is aligned to your target industry, built with the right keywords to pass applicant tracking systems, and reviewed by senior recruiters across the GCC and Middle East, so it matches real hiring expectations.": "كل مستند يُكتب ليناسب قطاعك المستهدف، بالكلمات المفتاحية الصحيحة لاجتياز أنظمة التوظيف الآلية، ويراجعه كبار مسؤولي التوظيف في الخليج والشرق الأوسط ليطابق توقعات التوظيف الفعلية.", "Through AI-driven application targeting and deliberate outreach, we place your profile in front of the people who drive hiring decisions across the GCC. Career Navigator is a positioning service, not a guarantee of placement.": "عبر استهداف ذكي وتواصل مدروس، نضع ملفك أمام من يتخذون قرارات التوظيف في الخليج. المرشد المهني خدمة تموضع وليس ضماناً للتوظيف.", "Khaleej Careers was founded in 2021 to support people who are serious about building and growing their careers. What started as a small initiative has grown into a trusted career support platform, working with professionals across MENA and Southeast Asia.": "تأسست خليج كارييرز عام 2021 لدعم الجادين في بناء مسيرتهم المهنية وتطويرها. ما بدأ كمبادرة صغيرة أصبح منصة موثوقة للدعم المهني تعمل مع المهنيين في الشرق الأوسط وشمال أفريقيا وجنوب شرق آسيا.", "We work with people at different stages. Some are just starting out, some are looking for a change, and others are stepping into senior roles. Wherever someone stands, we give clear and honest support.": "نعمل مع أشخاص في مراحل مختلفة؛ منهم من يبدأ للتو، ومنهم من يبحث عن تغيير، ومنهم من ينتقل إلى مناصب عليا. أينما كان الشخص، نقدم دعماً واضحاً وصادقاً.", "Confidential": "سري"};
const LOW={healthcare:'الرعاية الصحية',finance:'المالية','human resources':'الموارد البشرية',marketing:'التسويق',strategy:'الاستراتيجية',operations:'العمليات',technology:'التقنية','supply chain':'سلاسل الإمداد',engineering:'الهندسة','sales & service':'المبيعات والخدمة','general management':'الإدارة العامة'};
const REP={'Team Lead':'قائد الفريق','Head of Department':'رئيس القسم','Chief Executive Officer':'الرئيس التنفيذي','Board and Group CEO':'مجلس الإدارة والرئيس التنفيذي للمجموعة'};
const tr1=x=>AR[x]??x;
const RX=[
 [/^(\d+) min ago$/,m=>`قبل ${m[1]} دقيقة`],[/^(\d+) days ago$/,m=>`قبل ${m[1]} أيام`],[/^(\d+) min read$/,m=>`قراءة ${m[1]} دقائق`],
 [/^(\d+) open roles?$/,m=>`${m[1]} وظائف شاغرة`],[/^Career solution (\d) of 5$/,m=>`الخدمة ${m[1]} من 5`],[/^(\d+) of 5$/,m=>`${m[1]} من 5`],[/^(\d+) total$/,m=>`الإجمالي ${m[1]}`],
 [/^(\d+)\+ years of experience, with significant time in the GCC\.$/,m=>`خبرة ${m[1]} سنوات أو أكثر، مع فترة كبيرة في الخليج.`],
 [/^(.+) is hiring an? (.+) based in (.+)\. Reporting to the (.+), you will lead the (.+) agenda across the business and shape its next phase of growth in the GCC\.$/,m=>`تبحث ${tr1(m[1])} عن ${tr1(m[2])} في ${tr1(m[3])}. ستتبع لـ${REP[m[4]]||m[4]}، وتقود ملف ${LOW[m[5]]||m[5]} في الشركة وتسهم في مرحلة نموها التالية في الخليج.`],
 [/^Set and own the (.+) strategy, aligned with the group's growth plan\.$/,m=>`وضع استراتيجية ${LOW[m[1]]||m[1]} وقيادتها بما يتماشى مع خطة نمو المجموعة.`],
 [/^Welcome back, (.+)$/,m=>`مرحباً بعودتك، ${m[1]}`],[/^Save (.+)$/,m=>`حفظ ${tr1(m[1])}`],[/^Applicants · (.+)$/,m=>`المتقدمون · ${tr1(m[1])}`],
 [/^Applied to (.+) with your saved profile\. Reply within 48 hours\.$/,m=>`تم التقديم على ${tr1(m[1])} بملفك المحفوظ. سنرد خلال 48 ساعة.`],
 [/^Signed in as (.+)\. One-click apply is on\.$/,m=>`تم تسجيل الدخول باسم ${m[1]}. التقديم بنقرة واحدة مفعّل.`],
 [/^From AED (\d+) \/ (job|month)$/,m=>`من ${m[1]} درهم / ${m[2]==='job'?'وظيفة':'شهر'}`],[/^(.+) \/ mo$/,m=>`${m[1]} / شهرياً`],
 [/^“(.+)”$/,m=>`“${m[1]}”`]
];
function trS(s){if(AR[s]!==undefined)return AR[s];for(const [r,f] of RX){const m=s.match(r);if(m)return f(m)}
 if(/ · |, | – /.test(s)){let hit=false;const out=s.split(/( · |, )/).map(p=>{if(p===' · ')return p;if(p===', ')return '، ';if(AR[p]!==undefined){hit=true;return AR[p]}return p});if(hit)return out.join('')}return null}
const T=s=>LANG==='ar'?(trS(s)??s):s;
const TRN=new Set(),TRE=new Set(),ATTRS=['placeholder','aria-label','title','alt'];
function trNode(n){const v=n.nodeValue,t=v.trim();if(!t||!/[A-Za-z→←]/.test(t))return;const p=n.parentElement;if(!p||p.closest('[data-no-tr],script,style'))return;const r=trS(t);if(r==null)return;if(n.__en===undefined)n.__en=v;n.nodeValue=v.replace(t,r);TRN.add(n)}
function trEl(root){if(root.nodeType!==1||root.closest('[data-no-tr],script,style'))return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;const L=[];while(n=w.nextNode())L.push(n);L.forEach(trNode);
 [root,...root.querySelectorAll('[placeholder],[aria-label],[title],[alt]')].forEach(el=>{if(el.closest('[data-no-tr]'))return;ATTRS.forEach(a=>{const v=el.getAttribute&&el.getAttribute(a);if(!v||!/[A-Za-z]/.test(v))return;const r=trS(v.trim());if(r==null)return;el.__enA=el.__enA||{};if(el.__enA[a]===undefined)el.__enA[a]=v;el.setAttribute(a,r);TRE.add(el)})})}
function untr(){TRN.forEach(n=>{if(n.__en!==undefined)n.nodeValue=n.__en;delete n.__en});TRN.clear();TRE.forEach(el=>{for(const a in el.__enA||{})el.setAttribute(a,el.__enA[a]);delete el.__enA});TRE.clear()}
new MutationObserver(ms=>{if(LANG!=='ar')return;ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===3)trNode(n);else if(n.nodeType===1)trEl(n)}))}).observe(document.body,{childList:true,subtree:true});
function paintLang(){const d=document.documentElement;d.lang=LANG;d.dir=LANG==='ar'?'rtl':'ltr';$$('[data-lang-toggle]').forEach(b=>{b.textContent=LANG==='ar'?'English':'العربية';b.lang=LANG==='ar'?'en':'ar'})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-lang-toggle]');if(!b)return;LANG=LANG==='ar'?'en':'ar';try{localStorage.setItem('kc-lang',LANG)}catch(x){}document.documentElement.classList.add('intro-settled');paintLang();if(LANG==='ar')trEl(document.body);else untr();$('#mnav')?.classList.remove('open');route()});
paintLang();

const app=$('#app');

/* ---------- ICONS ---------- */
const I={
 ck:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12l4 4 10-10"/></svg>',
 save:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3.5h12v17l-6-4-6 4z"/></svg>',
 lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',
 pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="14" height="14"><path d="M12 21s-6-5.3-6-11a6 6 0 0112 0c0 5.7-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>',
 shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z"/></svg>',
 doc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg>',
 li:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 014 0v4M12 10v7"/></svg>',
 mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
 nav:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>',
 crown:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 8l4 4 4-7 4 7 4-4-2 11H6z"/></svg>',
 up:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 16V4M7 9l5-5 5 5M5 20h14"/></svg>',
 mail:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
 phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/></svg>',
 globe:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>',
 x:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3l10 10M13 3L3 13"/></svg>',
 search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
 eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 bolt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg>',
 bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0"/></svg>'
};

/* ---------- DATA (jobs from khaleejcareers.com/job.php; packages, dates, descriptions are sample) ---------- */
const CUR={Dubai:'AED','Abu Dhabi':'AED',Riyadh:'SAR',Jeddah:'SAR','Saudi Arabia':'SAR',Doha:'QAR',Manama:'BHD',Muscat:'OMR',Kuwait:'KWD'};
const CTRY={Dubai:'UAE','Abu Dhabi':'UAE',Riyadh:'KSA',Jeddah:'KSA','Saudi Arabia':'KSA',Doha:'Qatar',Manama:'Bahrain',Muscat:'Oman',Kuwait:'Kuwait'};
const raw=[
['Staff Nurse – ICU','Mediclinic','Riyadh','Entry-Level',1,[9,12]],
['Graduate Engineer Trainee','ADNOC','Abu Dhabi','Entry-Level',2,[12,15]],
['Junior Accountant','Majid Al Futtaim','Dubai','Entry-Level',1,[7,9]],
['Customer Experience Executive','Qatar Airways','Doha','Entry-Level',3,[6,8]],
['HR Coordinator','Zain','Kuwait','Entry-Level',2,[0.5,0.7]],
['Sales Executive','Omantel','Muscat','Entry-Level',4,[0.6,0.8]],
['Senior Manager – Strategy','','Manama','Mid-Level',2,[2.4,3.1]],
['VP – HR','NEOM','Saudi Arabia','Senior Management',5,[70,90]],
['Senior Director – Marketing','','Manama','Senior Management',4,null],
['SVP – HR','Al-Futtaim Group','Abu Dhabi','Leadership',1,[85,110]],
['Director – Operations','GEMS Education','Abu Dhabi','Senior Management',3,[55,68]],
['Senior Director – Technology','','Riyadh','Senior Management',6,[60,78]],
['Chief Financial Officer','','Riyadh','Leadership',2,null],
['Senior Director – Strategy','','Doha','Senior Management',7,[52,64]],
['Chief Financial Officer','Agility Logistics','Jeddah','Leadership',8,[95,120]],
['Chief Financial Officer','Saudi Telecom Company','Muscat','Leadership',8,null],
['VP – Marketing','','Manama','Senior Management',3,[4.8,6.2]],
['Managing Director – Supply Chain','Investcorp','Riyadh','Leadership',9,[90,115]],
['Country Head – Marketing','','Jeddah','Leadership',4,[65,80]],
['Head of Department – Marketing','Mubadala Capital','Doha','Senior Management',2,[45,58]],
['Lead Specialist – Marketing','Al-Futtaim Group','Riyadh','Mid-Level',2,[22,28]],
['Chief Operating Officer','Dubai Holding','Doha','Leadership',5,null],
['Senior Manager – Marketing','Bapco','Dubai','Mid-Level',1,[32,40]],
['Country Head – HR','','Riyadh','Leadership',10,[70,88]],
['VP – HR','Chalhoub Group','Manama','Senior Management',1,[4.5,5.8]],
['Managing Director – Strategy','','Muscat','Leadership',6,[4.2,5.4]],
['Head of Department – Strategy','','Manama','Senior Management',3,[3.6,4.4]],
['Chief Financial Officer','Qatar Insurance Company','Jeddah','Leadership',4,null],
['Chief Operating Officer','Ooredoo Business','Dubai','Leadership',6,[110,140]],
['Senior Director – HR','','Dubai','Senior Management',3,[62,75]],
];
const COL=['#1F2457','#3B2433','#4A5280','#8C7466','#2E3252','#5A4458','#36406E','#6E5E57'];
const fnOf=t=>/Nurse/.test(t)?'Healthcare':/Accountant/.test(t)?'Finance':/Sales|Customer/.test(t)?'Sales & Service':/Engineer/.test(t)?'Engineering':/HR/.test(t)?'Human Resources':/Marketing/.test(t)?'Marketing':/Strategy/.test(t)?'Strategy':/Financ/.test(t)?'Finance':/Operat/.test(t)?'Operations':/Technolog/.test(t)?'Technology':/Supply/.test(t)?'Supply Chain':'General Management';
const slug=s=>s.toLowerCase().replace(/[–—]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
I.bell='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15zM10 20a2 2 0 004 0"/></svg>';
I.wa='<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="10" fill="#25D366"/><path d="M8.5 7.5c-.6.6-1 1.6-.5 2.9.9 2.3 3.2 4.6 5.5 5.5 1.3.5 2.3.1 2.9-.5l.4-1.2-2-1-1 1c-1.2-.5-2.6-1.9-3.1-3.1l1-1-1-2z" fill="#fff"/></svg>';
const JOBS=raw.map((r,i)=>{const [t,co,city,lvl,d,band]=r;return{i,id:'job-'+slug(t+' '+(co||'confidential')+' '+city)+'-'+i,t,co:co||'Confidential',conf:!co,city,ctry:CTRY[city],lvl,d,band,cur:CUR[city],fn:fnOf(t),col:co?COL[i%COL.length]:null,ini:co?co.split(/\s+/).filter(w=>/^[A-Z]/.test(w)).slice(0,2).map(w=>w[0]).join(''):''}});
const IND=['Conglomerate','Energy','Banking & Finance','Real Estate','Healthcare','Technology','Retail','Logistics','Education','Government'];
JOBS.forEach(j=>{const i=j.i;j.mode=i%5===0?'Remote':i%3===0?'Hybrid':'On-site';j.type=i%7===3?'Contract':'Full-time';j.ind=IND[i%IND.length];j.exp=j.lvl==='Leadership'?'15+ years':j.lvl==='Senior Management'?'10–15 years':'5–10 years'});
const fmtBand=j=>{if(!j.band)return null;const f=n=>n<10?n.toFixed(1):Math.round(n);return `${j.cur} ${f(j.band[0])}–${f(j.band[1])}k`};
const lvlTag=l=>`<span class="tag ${l==='Leadership'?'au':''}">${{'Mid-Level':'Mid-level','Entry-Level':'Entry level','Senior Management':'Senior'}[l]||l}</span>`;
const markOf=j=>j.conf?`<span class="mark c" title="Confidential employer">${I.lock}</span>`:`<span class="mark" style="background:${j.col}">${j.ini}</span>`;
const ago=d=>d===1?'Yesterday':d+' days ago';

const SV=[
 {id:'resume-writing',n:'Resume Writing',ic:I.doc,sub:'Positioned. Polished. Reviewed by recruiters who hire across the GCC.',card:'Recruiter compatible and ATS friendly. Reviewed by TA experts who hire across the GCC.',price:199,
  body:['Your resume is often the first thing a recruiter sees, and it usually decides whether you move forward. With hundreds of applications for a single role, your CV has to clearly position you for the job you are targeting.','Each document is aligned to your target industry, built with the right keywords to pass applicant tracking systems, and reviewed by senior recruiters across the GCC and Middle East, so it matches real hiring expectations.'],
  inc:['ATS-aligned keyword mapping for your target industry','Reviewed by senior recruiters across GCC & Middle East','Achievement-led structure based on real hiring patterns','Two rounds of refinement included'],
  proc:[['Intake','Share your current CV and target roles'],['Strategy call','30 minutes with your writer'],['First draft','Delivered in 5 working days'],['Refine','Two rounds of edits until it is right']],best:'Anyone applying in the next 3 months'},
 {id:'linkedin-optimization',n:'LinkedIn Optimization',ic:I.li,sub:'A profile that surfaces in the right searches, at the right time.',card:'An SEO-led profile that surfaces in the right recruiter searches and positions you at the top.',price:189,
  body:['LinkedIn is where GCC recruiters search first. This is a full repositioning of your profile, built on keyword mapping aligned to how recruiters in the region actually search.','We refine every section against recruiter search behaviour and ranking signals, so the right people find you before a role is ever advertised.'],
  inc:['SEO-driven keyword & headline mapping',"Aligned to LinkedIn's recruiter-search ranking signals",'Repositioned summary, experience & skills sections','Built around current GCC hiring patterns'],
  proc:[['Audit','We review your profile and visibility'],['Keyword map','Terms recruiters use for your roles'],['Rewrite','Headline, About, experience, skills'],['Go live','We guide you through publishing']],best:'Passive candidates who want to be found'},
 {id:'interview-preparation',n:'Interview Preparation',ic:I.mic,sub:'Walk into the room with a clear narrative and a stronger presence.',card:'Walk into the room with a clear narrative and a stronger presence.',price:119,
  body:['Built for senior and leadership candidates. Structured sessions are modelled on real leadership-level hiring scenarios across the region.','We focus on positioning your impact, handling strategic and stakeholder questions, and walking in with a story the panel remembers.'],
  inc:['Structured sessions modelled on real leadership interviews','Sharpened narrative around impact and decision-making','Strategies for handling stakeholder & board-level conversations','Personalised feedback and replay drills'],
  proc:[['Brief','Tell us the role and the panel'],['Narrative','Build your career story'],['Mock sessions','Realistic panel simulations'],['Feedback','Recorded replay with notes']],best:'Candidates with an interview booked'},
 {id:'career-navigator',n:'Career Navigator',ic:I.nav,sub:'Stop applying. Start being found by the right people.',card:'Stop applying. Start positioning yourself with the right connections and references.',price:239,
  body:['The senior job market does not run on applications alone. The right opportunities surface through positioning, visibility and introductions. We position your profile across 80+ job portals and recruiter networks and connect you to decision-makers.','Through AI-driven application targeting and deliberate outreach, we place your profile in front of the people who drive hiring decisions across the GCC. Career Navigator is a positioning service, not a guarantee of placement.'],
  inc:['Profile positioned across 80+ job portals & recruiter networks','Direct connections with decision-makers and headhunters','Access to hidden job market and confidential mandates','AI-driven application targeting, ~90% competition reduction'],
  proc:[['Positioning','Profile and target list agreed'],['Distribution','Placed across 80+ portals and networks'],['Introductions','Decision-makers and headhunters'],['Tracking','Weekly update on every lead']],best:'Professionals ready to move in 3–6 months'},
 {id:'leadership-aid',n:'Leadership Aid',ic:I.crown,sub:'An end-to-end positioning programme for senior & C-suite professionals.',card:'An end-to-end positioning programme for senior & C-suite professionals.',price:1229,lead:true,
  body:['Leadership Aid is a full positioning programme, not a transactional service. It brings together resume strategy, LinkedIn optimisation, executive branding, Career Navigator and direct headhunter access.','You receive multiple resume versions and executive-level profile work aimed at senior search firms across the GCC and Middle East, with one advisor running the programme end to end.'],
  inc:['Multiple resume versions across functions & geographies','Executive-level LinkedIn SEO optimization','Career Navigator + dedicated headhunter access','Personal brand & narrative positioning for hidden leadership roles'],
  proc:[['Discovery','Confidential session with your advisor'],['Positioning','Resumes, LinkedIn and narrative'],['Access','Headhunter and decision-maker introductions'],['Support','Through offer and negotiation']],best:'Directors, VPs and C-suite'}
];
const svIdx=id=>SV.findIndex(s=>s.id===id);

/* ---------- DESIGN NOTES ---------- */
const NOTES={
 logo:['Your logo, kept recognisable','We kept your tower mark, wordmark and green so the brand stays familiar (redrawn here as a placeholder; the final build uses your logo file). The tagline sits underneath at small size, readable but quiet.'],
 'nav-cta':['One primary action, always visible','"Upload CV" is the most valuable action for the business, so it is the only filled button in the header. Sign in stays as a quiet text link.'],
 'hero-h':['Your own headline, kept','We kept "Find the right opportunities, not just job listings." It is a strong promise. Colour is only used on the word that carries the meaning.'],
 'hero-search':['Search first, three fields only','Role, location and level mirror the filters on the jobs page, so nothing a candidate types is lost when they land there. Locations are the cities you already list.'],
 'hero-stage':['A real map of the GCC, in 3D','The hero is an accurate map of the six GCC countries, tilted in 3D and gently following the mouse. Gold routes show talent moving between cities, each city shows its live role count, and hovering a country shows its roles. Tapping a city or country opens Find Jobs already filtered. It shows your regional reach and works as a shortcut.'],
 'proof':['Proof, stated plainly','Your three strongest numbers sit under the search as plain text. Big stat tiles would compete with the search box.'],
 'logos':['Proof in motion','A slow conveyor of real live mandates sits right under the hero (hover to pause), with hiring companies underneath. Employer names scroll at reading speed. Swap in the logo files from your current site once usage is cleared.'],
 'home-jobs':['Real mandates up front','Six live roles show up straight away so a visitor can judge quality before scrolling further. Confidential employers get a lock mark instead of a fake logo, which reads as discreet, not empty.'],
 'pkg':['Package shown where possible','Research: 44% of job seekers will not apply when pay is hidden. Where the employer agrees we show a monthly band in local currency; otherwise we say when it is disclosed, so it never feels withheld.','Patriot Software survey, Jan 2026'],
 'how':['Scroll-driven story','Your three steps, told as the visitor scrolls: the CV tilts in 3D, gets scanned and rewritten, scores count up, and a match appears. Abstract "positioning" becomes something people can see.'],
 'services':['Prices visible on the overview','Prices are already public on each service page. Showing them on the cards removes a click and helps visitors self-select.'],
 'lead':['Leadership Aid gets its own weight','Your highest-value service is the only dark block on the page, with the brand green and a touch of gold reserved for the leadership tier.'],
 'why':['Features shown as product moments','"Why choose us" becomes four small working screens rather than four icons, which is far more convincing for a premium audience.'],
 'oneclick':['Fill in once, apply in one click','Visitors who are not signed in see a short invitation to create a profile. Once signed in, every Apply button turns into "Apply in 1 click". Research shows half of younger candidates abandon long applications, so this removes the main drop-off point.','HireClix 2025'],
 'auth':['Low-friction sign-in','LinkedIn and Google first, then a passwordless email link. Creating a profile asks for only name and email; the CV can come later.'],
 'cities':['Real places, real numbers','City cards use local photography with the live role count, and open the job list already filtered to that city.'],
 'filters':['Filters that stay put','On desktop, filters live in a sticky side column; on mobile they open in a bottom sheet. Counts next to each option prevent dead-end searches.'],
 'active':['Easy to undo','Every active filter shows as a removable chip above the results, so nobody is stuck in an empty list.'],
 'jrow':['Scannable rows','Title, employer, location and level read left to right in one line; the package aligns in its own column so it can be compared down the list.'],
 'apply-card':['Apply panel follows the reader','On a long job description the apply panel stays in view. It also explains the concierge model, which is your differentiator.'],
 'process':['What happens after I apply','Candidates told surveys their biggest frustration is silence. Spelling out each concierge step and its timing builds trust before they hit apply.','Employ 2025; LinkedIn UAE, Jan 2026'],
 'drawer':['Same fields as today, less friction','The form keeps your current fields (name, email, phone, message, resume) but slides in beside the role so context is never lost, with drag-and-drop upload and inline errors.'],
 'seg':['Experience selector drives the price','Your pages already ask for experience. Making it a single tap that updates the price keeps the decision on one screen.'],
 'buy':['Purchase card kept in view','Price, inclusions and the buy button stay visible while reading. The secure-payment line from your current site sits under the button where doubt appears.'],
 'proc-s':['How the service runs','Each service page now shows the four steps and timing. Premium buyers want to know what they are paying for before they pay.'],
 'faq':['Answer objections early','Short FAQs handle the questions that otherwise become emails.'],
 'compare':['Compare all five at once','A single table lets visitors see which service fits without opening five pages. Leadership Aid is highlighted as the complete package.'],
 'finder':['Help choosing in two taps','Two quick questions recommend the right service. This reduces the "which one do I need?" emails.'],
 'stepper':['Three short steps','Upload is split into three small steps with progress shown. Short steps feel faster and fewer people give up.','HireClix 2025'],
 'contact':['Contact details you can copy','Email and phone are shown as text with copy buttons, which works on every device.']
};

/* ---------- RENDERERS ---------- */
const jobCard=j=>{const b=fmtBand(j);return `<article class="jcard rv" data-go="${j.id}" tabindex="0">
 <div class="top">${markOf(j)}<button class="save" aria-label="Save ${j.t}" aria-pressed="${saved.has(j.i)}" data-save="${j.i}">${I.save}</button></div>
 <div><h3>${j.t}</h3><div class="co">${j.conf?'Confidential · Recruiter engaged':j.co}</div></div>
 <div style="display:flex;gap:6px;flex-wrap:wrap">${lvlTag(j.lvl)}<span class="tag">${I.pin} ${j.city}</span></div>
 <div class="ft"><div class="pk num"><b>${b||'Disclosed at shortlist'}</b><small>${b?'per month, tax-free':'Package open for discussion'}</small></div><small class="small">${ago(j.d)}</small></div>
</article>`};

const HERO_IMG='images/hero-burj-al-arab.jpg';
const LV_IMG={e:'images/level-entry.jpg',m:'images/level-mid.jpg',s:'images/level-senior.jpg',l:'images/level-leadership.jpg'};
const PROFILE_IMG='images/profile-candidate.jpg';
const PALMS_IMG='images/burj-khalifa-palms.jpg';
function home(){
 const LV=[['Entry level','Entry-Level','0 to 3 years','Graduates and early-career professionals taking their first step in the Gulf.','Staff nurse · Graduate engineer · Junior accountant',LV_IMG.e,'.47',1.5,.3],['Mid level','Mid-Level','3 to 8 years','Specialists ready for more scope, a bigger team or a new country.','Specialist · Manager · Team lead',LV_IMG.m,'.42',1.58,.3],['Senior','Senior Management','8 to 15 years','Heads of function and directors moving into regional roles.','Director · Head of department · VP',LV_IMG.s,'.62',1.5,.42],['Leadership','Leadership','15+ years','Executives and board-level leaders, often hired through confidential searches.','CEO · CFO · Chief HR Officer',LV_IMG.l,'.17',1.5,.36]];
 const latest=[0,6,2,8,1,3,10,5].map(i=>JOBS[i]);
 return `
<section class="kh" id="kh">
 <div class="kh-media" aria-hidden="true"><img src="${HERO_IMG}" alt="" width="2200" height="1467"></div>
 <div class="wrap kh-in" id="khIn">
  <h1 aria-label="${T('Find the right opportunities, not just job listings.')}"><span class="h-a">${T('Find the right opportunities,').split(' ').map((w,i)=>`<span class="w" aria-hidden="true"><span style="--d:${i*.08}s">${w}</span></span>`).join(' ')}</span> <span class="h-b">${T('not just job listings.').split(' ').map((w,i)=>`<span aria-hidden="true" style="--d:${.45+i*.1}s">${w}</span>`).join(' ')}</span></h1>
  <form class="ks" id="hs" role="search">
   <label class="ks-f" for="hq">${I.search}<input id="hq" placeholder="Job title, skill or company" autocomplete="off" aria-label="Job title, skill or company"></label>
   <label class="ks-f ks-loc" for="hl"><select id="hl" aria-label="Location"><option value="">All GCC</option>${[...new Set(JOBS.map(j=>j.city))].sort().map(c=>`<option value="${c}">${c}</option>`).join('')}</select></label>
   <button class="btn ks-go" type="submit" aria-label="Search jobs">Search jobs</button>
  </form>
 </div>
 <a class="kh-scroll" href="#stages" aria-label="Scroll down"><span></span></a>
</section>

<section class="wrap ksec rvs" id="stages">
 <div class="kst-h"><h2>Wherever you are in your career</h2><p>From a first job to the boardroom, every role is matched to the level it is meant for.</p></div>
 <div class="kst" id="kst">${LV.map(([t,v,y,d,ex,img,fx,ar,fy],k)=>`<button type="button" class="kst-c" data-st="${v}" style="--k:${k};--fx:${fx};--ar:${ar};--fy:${fy}"><span class="kst-ph" aria-hidden="true" style="background-image:url('${img}')"></span>
  <span class="kst-y">${y}</span><b>${t}</b>
  <span class="kst-more"><span class="kst-d">${d}</span><span class="kst-e">${ex}</span><span class="kst-go">Browse ${t.toLowerCase()} roles <span class="ar">→</span></span></span>
 </button>`).join('')}</div>
</section>

<section class="wrap ksec rvs" id="profile"><div class="kpr">
 <figure class="kpr-img"><img id="kprImg" src="${PROFILE_IMG}" alt="A professional at her desk, the person behind one profile" width="900" height="1209" loading="lazy"></figure>
 <div class="kpr-t">
  <p class="kpr-k">Your profile</p>
  <h2>One profile.<br>Every application.</h2>
  <ul class="kpr-s" id="kprS">
   <li>Fill in your details once.</li>
   <li>Apply to any role in one click.</li>
   <li>Follow every application, from applied to interview.</li>
   <li>Hear about new roles first.</li>
  </ul>
  <a href="#sign-up" class="kpr-cta">Create your profile <span class="ar">→</span></a>
 </div>
</div></section>

<section class="wrap ksec rvs" id="latest">
 <div class="khd"><h2>Latest roles</h2><div class="klt" id="klt">${[['All',''],...LV.map(x=>[x[0],x[1]])].map(([t,v],k)=>`<button type="button" data-f="${v}" aria-pressed="${k===0}">${t}</button>`).join('')}</div></div>
 <div class="kjobs" id="kjobs">${jobRows(latest)}</div>
 <a href="#jobs" class="kall">View all roles <span class="ar">→</span></a>
</section>

<section class="wrap ksec rvs">
 <div class="khd"><h2>Career services</h2><a href="#solutions">Compare all <span class="ar">→</span></a></div>
 <div class="ksv" id="ksv">
  <div class="ksv-tabs" role="tablist" aria-label="Career services">${SV.map((s,i)=>`<button type="button" role="tab" id="kt${i}" aria-selected="${i===0}" aria-controls="ksp" data-i="${i}"><span>${s.n}</span><i class="num">$${s.price.toLocaleString()}</i></button>`).join('')}</div>
  <div class="ksv-p" id="ksp" role="tabpanel" aria-labelledby="kt0">${SV.map((s,i)=>`<div class="ksv-pane${i===0?' on':''}" data-pane="${i}" ${i===0?'':'aria-hidden="true"'}>${svPanel(i)}</div>`).join('')}</div>
 </div>
 <div class="kacc" id="kacc">${SV.map((s,i)=>`<div class="kac"><button type="button" class="kac-h" aria-expanded="false"><span>${s.n}</span><i class="num">$${s.price.toLocaleString()}</i></button><div class="fwrap"><div class="fbody"><div class="kac-b">${svPanel(i)}</div></div></div></div>`).join('')}</div>
</section>

<section class="wrap ksec rvs"><div class="kemp">
 <div><h2>Hiring in the Gulf?</h2><p>Post a role, search candidates by level and country, and track every applicant in one place.</p></div>
 <div class="kemp-a"><a href="#employers" class="btn btn-w">Post a job</a><a href="#employers" class="btn kemp-g">See employer plans</a></div>
</div></section>`;
}
const postedAgo=t=>{const m=Math.floor((Date.now()-t)/60000);return m<1?'<i class="kj-dot"></i>Posted now':m<60?`${m} min ago`:'Posted today'};
function jobRow(j,k,t){const b=fmtBand(j);return `<a class="kj${Date.now()-t<60000?' kj-new':''}" href="#${j.id}" style="--k:${k}" data-t="${t}">${markOf(j)}<span class="kj-t"><b>${j.t}</b><small>${j.conf?'Confidential employer':j.co}</small></span><span class="kj-c">${j.city}</span><span class="kj-l">${lvlTag(j.lvl)}</span><span class="kj-p num">${b?b+' <small>/ month</small>':'<small>On request</small>'}</span><span class="kj-d">${postedAgo(t)}</span></a>`}
const SEED=[2,6,14,27,41];function jobRows(L){const n=Date.now();return L.slice(0,5).map((j,k)=>jobRow(j,k,n-SEED[k]*60000)).join('')}
let feedT,feedL;function startFeed(){clearTimeout(feedT);clearInterval(feedL);const box=$('#kjobs');if(!box)return;
 const fit=()=>{const r=[...box.querySelectorAll('.kj:not(.kj-out)')].slice(0,5);box.style.height=r.reduce((h,x)=>h+x.offsetHeight,0)+'px'};fit();box.onresize=null;addEventListener('resize',fit);
 const relabel=()=>{if(!document.body.contains(box)){clearInterval(feedL);return}box.querySelectorAll('.kj').forEach(r=>{const t=+r.dataset.t;r.querySelector('.kj-d').innerHTML=postedAgo(t);r.classList.toggle('kj-new',Date.now()-t<60000)})};feedL=setInterval(relabel,10000);
 if(reduce)return;let pause=false;box.onmouseenter=()=>pause=true;box.onmouseleave=()=>pause=false;
 const tick=()=>{if(!document.body.contains(box))return;if(pause||document.hidden){feedT=setTimeout(tick,2000);return}
  const v=box.dataset.f||'';const pool=v?JOBS.filter(j=>j.lvl===v):JOBS;
  if(pool.length>5){const shown=[...box.querySelectorAll('.kj')].map(a=>a.getAttribute('href').slice(1));let i=+(box.dataset.p||5),n=null;for(let t=0;t<pool.length;t++){const c=pool[(i+t)%pool.length];if(!shown.includes(c.id)){n=c;box.dataset.p=(i+t+1)%pool.length;break}}
   if(n){relabel();box.insertAdjacentHTML('afterbegin',jobRow(n,0,Date.now()));const rows=box.querySelectorAll('.kj');const last=rows[rows.length-1];last.classList.add('kj-out');fit();setTimeout(()=>{last.remove();fit()},600)}}
  feedT=setTimeout(tick,60000+Math.random()*60000)};
 let first=false;const go1=()=>{if(first)return;first=true;feedT=setTimeout(tick,1200)};
 if('IntersectionObserver' in window){const o=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){o.disconnect();go1()}},{threshold:.4});o.observe(box)}else go1()}
function placeHero(){const m=$('.kh-media');if(!m)return;const r=m.getBoundingClientRect(),W=r.width,H=r.height;if(!W||!H)return;
 const iw=2200,ih=1467,img=m.querySelector('img');const op=(getComputedStyle(img).objectPosition||'50% 50%').split(' ').map(v=>parseFloat(v)/100);
 const sc=Math.max(W/iw,H/ih),dw=iw*sc,dh=ih*sc,ox=(W-dw)*(op[0]||.5),oy=(H-dh)*(isNaN(op[1])?.5:op[1]);
 const mastX=ox+.6436*dw,topY=oy+.0928*dh,baseY=oy+.8186*dh,u0=(baseY-topY)/22.5;
 const m0x=mastX-14.5*u0,m0y=topY-4.5*u0,ax=m0x+12.8*u0,ay=m0y+20*u0,u1=900;
 const st=document.documentElement.style;st.setProperty('--m0x',m0x+'px');st.setProperty('--m0y',m0y+'px');st.setProperty('--m0s',30*u0+'px');
 st.setProperty('--m1x',(ax-12.8*u1)+'px');st.setProperty('--m1y',(ay-20*u1)+'px');st.setProperty('--m1s',30*u1+'px');
 const cx=r.left+m0x+12*u0,cy=r.top+m0y+15*u0;st.setProperty('--gx',(cx-innerWidth/2)+'px');st.setProperty('--gy',(cy-innerHeight/2)+'px');st.setProperty('--gk',(30*u0/110).toFixed(4))}
function svPanel(i){const s=SV[i];const days={0:'5 working days',1:'5 working days',2:'1 to 2 weeks',3:'3 to 6 months',4:'Programme, 3 months'}[i];return `<div class="ksv-in">
 <p class="ksv-k">${s.lead?'For senior and C-suite leaders':s.best}</p>
 <h3>${s.n}</h3><p class="ksv-s">${s.sub}</p>
 <ul>${s.inc.map(x=>`<li>${I.ck}<span>${x}</span></li>`).join('')}</ul>
 <div class="ksv-f"><div><b class="num">$${s.price.toLocaleString()}</b><small>One-time · ${days}</small></div><a href="#${s.id}" class="btn btn-g">View ${s.n} <span class="ar">→</span></a></div>
</div>`}

function leadBlock(){const s=SV[4];return `<a class="svc lead rv" href="#leadership-aid" data-n="lead"><span class="spot"></span>
 <div style="position:relative;z-index:1"><span class="tag">For leaders · Senior & C-suite</span><h3>Leadership Aid</h3><p>${s.sub} It is not a transactional service.</p>
  <div class="bot"><div class="price"><b class="num">$1,229</b><small>One-time investment, inclusive of all taxes</small></div><span class="btn btn-w">Explore the programme <span class="ar">→</span></span></div></div>
 <ul>${s.inc.map(x=>`<li>${I.ck}<span>${x}</span></li>`).join('')}</ul></a>`}
function mq(){const c=['Saudi Aramco','Emaar','DP World','Majid Al Futtaim','Siemens Energy','Roche','Mashreq','Ma’aden','Baker Hughes','stc','Novo Nordisk','DSV','Johnson & Johnson','Azadea Group','SDAIA','FedEx','CEVA Logistics','AAIB','Bristol Myers Squibb','Life Pharmacy'];return [...c,...c].map((x,i)=>`<span${i>=c.length?' aria-hidden="true"':''}>${x}</span>`).join('')}


/* ---------- NEW PAGES: dashboard, companies, advice, employers ---------- */
const ph=(crumb,title,lede)=>`<section class="ph"><div class="wrap"><div class="crumb"><a href="#home">Home</a><span>/</span><span>${crumb}</span></div><h1>${title}</h1>${lede?`<p class="lede">${lede}</p>`:''}</div></section>`;
const STAGES=['Applied','Viewed','Shortlisted','Interview'];
function dashboard(){
 const nm=me.name;const apps=[[1,3],[3,2],[6,1],[9,0]];const sc=j=>(j.fn===me.fn?3:0)+(j.lvl===me.lvl?2:0)+(j.city===me.city?1:0);const rec=JOBS.filter(j=>!apps.some(a=>a[0]===j.i)).sort((a,b)=>sc(b)-sc(a)).slice(0,4);
 return ph('My Dashboard',`Welcome back, ${nm.split(' ')[0]}`,'Roles, alerts and updates based on your profile.')+`
 <section class="wrap"><div class="d-prof"><span>Matching on</span>${[me.role,me.lvl,me.fn,me.city+' · open to GCC'].map(x=>`<b>${x}</b>`).join('')}<a href="#upload-cv">Edit preferences</a></div></section>
 <section class="wrap d-g">
  <div class="d-main">
   <div class="d-stats">
    <div><span>Profile strength</span><b class="num">82%</b><div class="d-bar"><i style="width:82%"></i></div><a href="#upload-cv">Add notice period to reach 90%</a></div>
    <div><span>Recruiter views</span><b class="num">27</b><small>Last 30 days</small></div>
    <div><span>Recruiter contacts</span><b class="num">4</b><small>2 awaiting your reply</small></div>
    <div><span>Applications</span><b class="num">${apps.length}</b><small>1 interview scheduled</small></div>
   </div>
   <div class="d-card"><div class="d-h"><h2>Application status</h2><a href="#jobs">Find more roles →</a></div>
    ${apps.map(([i,st])=>{const j=JOBS[i];return `<div class="d-app"><div class="d-app-t">${markOf(j)}<div><b>${j.t}</b><small>${j.conf?'Confidential':j.co} · ${j.city}</small></div></div><ol class="d-track">${STAGES.map((s,k)=>`<li class="${k<st?'done':k===st?'now':''}">${s}</li>`).join('')}</ol></div>`}).join('')}
   </div>
   <div class="d-card"><div class="d-h"><h2>Recommended for you</h2><span class="small">Matched to your function, level and location</span></div>
    ${rec.map(j=>`<a class="d-rec" href="#${j.id}">${markOf(j)}<div><b>${j.t}</b><small>${j.conf?'Confidential':j.co} · ${j.city} · ${j.mode}</small></div><span class="num">${fmtBand(j)||'On request'}</span></a>`).join('')}
   </div>
  </div>
  <aside class="d-side">
   <div class="d-card"><div class="d-h"><h2>Job alerts</h2><span class="small" id="alN">${ALERTS.length} of 5</span></div>
    <div id="alL">${alertList()}</div>
    <form class="d-alf" id="alF"><input id="alQ" placeholder="Role or keyword" aria-label="Alert keyword"><div class="two"><select id="alC" aria-label="Location"><option value="All GCC">All GCC</option>${[...new Set(JOBS.map(j=>j.city))].map(c=>`<option value="${c}">${c}</option>`).join('')}</select><select id="alFq" aria-label="Frequency"><option value="Daily">Daily</option><option value="Weekly">Weekly</option></select></div><div class="two"><select id="alCh" aria-label="Send by"><option value="Email">Email</option><option value="App notification">App notification</option></select><button class="btn btn-g btn-sm" type="submit">Add alert</button></div></form>
   </div>
   <div class="d-card"><div class="d-h"><h2>Saved jobs</h2></div>${(saved.size?[...saved]:[2,5]).slice(0,3).map(i=>{const j=JOBS[i];return `<a class="d-mini" href="#${j.id}"><b>${j.t}</b><small>${j.city}</small></a>`}).join('')}</div>
   <div class="d-card d-boost"><b>Get seen first by recruiters</b><p>Featured Profile places you at the top of recruiter searches and highlights your profile for 3 months.</p><a href="#solutions" class="btn btn-w btn-sm">See profile boosts</a></div>
   <div class="d-card"><div class="d-h"><h2>AI CV tools</h2></div><p class="small" style="margin-bottom:12px">Tailor your CV to any job description, write a profile summary and draft a cover email.</p><a href="#upload-cv" class="btn btn-o btn-sm">Open CV tools</a></div>
  </aside>
 </section>`}
function alertList(){return ALERTS.map((a,k)=>`<div class="d-al"><div><b>${a.q.replace(/</g,'&lt;')}</b><small>${a.loc} · ${a.f} · ${a.ch}</small></div><button class="x" data-rmal="${k}" aria-label="Delete alert">${I.x}</button></div>`).join('')}
function bindDash(){
 const draw=()=>{$('#alL').innerHTML=alertList();$('#alN').textContent=ALERTS.length+' of 5'};
 $('#alL').onclick=e=>{const b=e.target.closest('[data-rmal]');if(b){ALERTS.splice(+b.dataset.rmal,1);draw()}};
 $('#alF').onsubmit=e=>{e.preventDefault();const q=$('#alQ').value.trim();if(!q){$('#alQ').focus();return}if(ALERTS.length>=5){toast('You can keep up to 5 alerts. Delete one to add another.');return}ALERTS.push({q,loc:$('#alC').value,f:$('#alFq').value,ch:$('#alCh').value});$('#alQ').value='';draw();toast('Alert added')};
}
function companies(){
 const cos=[...new Set(JOBS.filter(j=>!j.conf).map(j=>j.co))].map(c=>{const js=JOBS.filter(j=>j.co===c);return{c,n:js.length,j:js[0]}});
 return ph('Companies','Companies hiring across the GCC','Verified employers with open roles on Khaleej Careers.')+`
 <section class="wrap" style="padding-top:28px"><div class="jsearch" style="margin-top:0"><div class="in">${I.search}<input id="coQ" placeholder="Search companies" aria-label="Search companies"></div></div>
 <div class="co-g" id="coG">${cos.map(o=>`<a class="co-c" href="#jobs" data-co="${o.c}">${markOf(o.j)}<div><b>${o.c}</b><small>${o.j.ind} · ${o.j.city}</small></div><span class="tag gr">${o.n} open role${o.n>1?'s':''}</span></a>`).join('')}</div></section>`}
function bindCompanies(){
 $('#coQ').oninput=e=>{const q=e.target.value.toLowerCase();$$('.co-c').forEach(a=>a.hidden=!a.dataset.co.toLowerCase().includes(q))};
 $('#coG').onclick=e=>{const a=e.target.closest('[data-co]');if(!a)return;e.preventDefault();['lv','city','fn','mode','type','ind'].forEach(k=>F[k].clear());F.q=a.dataset.co;F.page=1;location.hash='jobs'};
}
function advice(){
 const cats=['Job search','CV & cover letters','Interviews','Salary & negotiation','Career growth','Working in the GCC'];
 const arts=[['Working in the GCC','How notice periods work across the six GCC countries',6],['CV & cover letters','What GCC recruiters look for in a senior CV',5],['Interviews','Preparing for a panel interview at director level',7],['Salary & negotiation','Understanding GCC packages: basic, housing and allowances',8],['Job search','Why most leadership roles are never advertised',4],['Career growth','Moving from country manager to regional role',6]];
 return ph('Career Advice','Career advice','Practical guides for professionals building a career in the Gulf.')+`
 <section class="wrap" style="padding-top:28px"><div class="opts" id="advC"><button type="button" aria-pressed="true">All</button>${cats.map(c=>`<button type="button" aria-pressed="false">${c}</button>`).join('')}</div>
 <div class="adv-g">${arts.map(([c,t,m])=>`<a class="adv" href="#career-advice" data-cat="${c}"><span class="tag">${c}</span><h3>${t}</h3><small>${m} min read</small></a>`).join('')}</div>
 <p class="sample" style="margin-top:20px">Article titles are suggestions for the content plan.</p></section>`}
function employers(){
 const plans=[['Job Posting','From AED 199 / job',['Post a job live for 30 days','Applicants in your dashboard','Screening questions','Edit, pause or close anytime']],['Resume Access','From AED 999 / month',['Search the candidate database','500 profile unlocks (credits)','Contact candidates by email','Save searches and shortlists'],true],['Custom','Talk to us',['Multiple recruiter logins','Bulk job posting','Company page and branding','Dedicated account manager']]];
 return `<section class="ph"><div class="wrap emp-h"><div><div class="crumb"><a href="#home">Home</a><span>/</span><span>For Employers</span></div><h1>Hire mid-senior and leadership talent across the GCC</h1><p class="lede">Post jobs, search verified candidates and manage every applicant in one dashboard.</p><div style="display:flex;gap:10px;margin-top:24px;flex-wrap:wrap"><a href="#contact" class="btn btn-g">Post a job</a><a href="#contact" class="btn btn-o">Request a demo</a></div></div>
 <div class="emp-ui"><div class="d-h"><b>Applicants · SVP – HR</b><span class="small">42 total</span></div>${[['New',18],['Shortlisted',9],['Interview',4],['Offer',1]].map(([s,n])=>`<div class="emp-row"><span>${s}</span><div class="d-bar"><i style="width:${n/18*100}%"></i></div><b class="num">${n}</b></div>`).join('')}<div class="emp-cr"><span>Resume credits</span><b class="num">412 / 500</b></div></div></div></section>
 <section class="wrap" style="padding-top:48px"><div class="emp-f">${[['Post jobs','Publish roles to professionals across six GCC markets. Applicants arrive in your dashboard.'],['Search the database','Filter candidates by role, level, location, industry and notice period. Each profile you unlock uses one credit.'],['Track applicants','Move candidates from new to shortlisted, interview and offer. Notes and history stay with each candidate.'],['Company page','Show your company profile, culture and open roles on a branded page.']].map(([t,p])=>`<div><h3>${t}</h3><p>${p}</p></div>`).join('')}</div>
 <h2 class="h2" style="margin-top:72px">Plans</h2><div class="emp-p">${plans.map(([n,p,f,hl])=>`<div class="${hl?'hl':''}"><span class="small">${n}</span><b>${p}</b><ul>${f.map(x=>`<li>${I.ck}<span>${x}</span></li>`).join('')}</ul><a href="#contact" class="btn ${hl?'btn-w':'btn-o'}">Get started</a></div>`).join('')}</div>
 <p class="sample" style="margin-top:16px">Plan prices are placeholders for Khaleej Careers to set.</p></section>`}

/* JOBS LIST */
const F={q:'',lv:new Set(),city:new Set(),fn:new Set(),mode:new Set(),type:new Set(),ind:new Set(),pk:false,sort:'new',page:1};
const ALERTS=[{q:'Chief Financial Officer',loc:'Dubai',f:'Daily',ch:'Email'},{q:'HR Director',loc:'All GCC',f:'Weekly',ch:'App notification'}];
const PER=8;
function filtered(){const q=F.q.toLowerCase();let L=JOBS.filter(j=>(!q||(j.t+' '+j.co+' '+j.city+' '+j.fn+' '+j.ind).toLowerCase().includes(q))&&(!F.lv.size||F.lv.has(j.lvl))&&(!F.city.size||F.city.has(j.city))&&(!F.fn.size||F.fn.has(j.fn))&&(!F.mode.size||F.mode.has(j.mode))&&(!F.type.size||F.type.has(j.type))&&(!F.ind.size||F.ind.has(j.ind))&&(!F.pk||j.band));
 if(F.sort==='new')L.sort((a,b)=>a.d-b.d);if(F.sort==='lvl'){const o={'Leadership':0,'Senior Management':1,'Mid-Level':2,'Entry-Level':3};L.sort((a,b)=>o[a.lvl]-o[b.lvl])}return L}
function cnt(key,val){return JOBS.filter(j=>j[key]===val).length}
function opt(group,val,label,key){return `<label class="opt"><input type="checkbox" data-f="${group}" value="${val}" ${F[group].has(val)?'checked':''}>${label||val}<span class="c">${cnt(key,val)}</span></label>`}
function jobs(){
 const cities=[...new Set(JOBS.map(j=>j.city))].sort(),fns=[...new Set(JOBS.map(j=>j.fn))].sort();
 return `<section class="ph"><div class="wrap">
  <div class="crumb"><a href="#home">Home</a><span>/</span><span>Find Jobs</span></div>
  <h1>Curated roles across the GCC</h1>
  <p class="lede">Roles at every level across the UAE, Saudi Arabia, Qatar, Oman, Bahrain and Kuwait. Some employers stay confidential until shortlist, positioned for the candidates we represent.</p>
  <form class="jsearch" id="js" role="search"><div class="in">${I.search}<input id="jq" placeholder="Search by title, company, city or function" value="${F.q.replace(/"/g,'&quot;')}" aria-label="Search jobs"></div><button class="btn btn-g" type="submit">Search</button><button type="button" class="btn btn-o mfilter" id="mf">Filters</button></form>
 </div></section>
 <section class="wrap jl-g">
  <aside class="side" id="side" data-n="filters">
   <div style="display:flex;justify-content:space-between;align-items:center" class="sh"><b>Filters</b><button type="button" class="x mfilter" id="sfx" aria-label="Close filters">${I.x}</button></div>
   <div class="fgrp"><button type="button" class="fsum" aria-expanded="false"><h4>Level</h4><em class="fcnt" data-fc="lv">${F.lv.size?F.lv.size:''}</em></button><div class="fwrap"><div class="fbody"><div class="fin">${opt('lv','Leadership',null,'lvl')}${opt('lv','Senior Management',null,'lvl')}${opt('lv','Mid-Level','Mid-level','lvl')}${opt('lv','Entry-Level','Entry level','lvl')}</div></div></div></div>
   <div class="fgrp"><button type="button" class="fsum" aria-expanded="false"><h4>Location</h4><em class="fcnt" data-fc="city">${F.city.size?F.city.size:''}</em></button><div class="fwrap"><div class="fbody"><div class="fin">${cities.map(c=>opt('city',c,null,'city')).join('')}</div></div></div></div>
   <div class="fgrp"><button type="button" class="fsum" aria-expanded="false"><h4>Function</h4><em class="fcnt" data-fc="fn">${F.fn.size?F.fn.size:''}</em></button><div class="fwrap"><div class="fbody"><div class="fin">${fns.map(c=>opt('fn',c,null,'fn')).join('')}</div></div></div></div>
   <div class="fgrp"><button type="button" class="fsum" aria-expanded="false"><h4>Work mode</h4><em class="fcnt" data-fc="mode">${F.mode.size?F.mode.size:''}</em></button><div class="fwrap"><div class="fbody"><div class="fin">${['On-site','Hybrid','Remote'].map(v=>opt('mode',v,null,'mode')).join('')}</div></div></div></div>
   <div class="fgrp"><button type="button" class="fsum" aria-expanded="false"><h4>Job type</h4><em class="fcnt" data-fc="type">${F.type.size?F.type.size:''}</em></button><div class="fwrap"><div class="fbody"><div class="fin">${['Full-time','Contract'].map(v=>opt('type',v,null,'type')).join('')}</div></div></div></div>
   <div class="fgrp"><button type="button" class="fsum" aria-expanded="false"><h4>Industry</h4><em class="fcnt" data-fc="ind">${F.ind.size?F.ind.size:''}</em></button><div class="fwrap"><div class="fbody"><div class="fin">${[...new Set(JOBS.map(j=>j.ind))].sort().map(v=>opt('ind',v,null,'ind')).join('')}</div></div></div></div>
   <div class="fgrp"><button type="button" class="fsum" aria-expanded="false"><h4>Package</h4></button><div class="fwrap"><div class="fbody"><div class="fin"><label class="opt"><input type="checkbox" id="pkf" ${F.pk?'checked':''}>Package band shown<span class="c">${JOBS.filter(j=>j.band).length}</span></label></div></div></div></div>
   <button type="button" class="btn btn-o btn-sm" id="clr">Clear all filters</button>
  </aside>
  <div>
   <div class="oneclick" id="oneclickBar" data-n="oneclick"></div>
   <div class="lbar"><span class="res" id="res"></span><div style="display:flex;gap:8px;align-items:center"><button type="button" class="btn btn-o btn-sm" id="mkAlert">${I.bell} Create job alert</button><div class="sel"><select id="sort" aria-label="Sort"><option value="new">Newest first</option><option value="lvl">Seniority</option></select></div></div></div>
   <div class="chips-on" id="chips" data-n="active"></div>
   <div id="list" style="margin-top:8px"></div>
   <div class="pager" id="pager"></div>
   <p class="sample" style="margin-top:20px">Roles and employers are from your current job board (24 shown of 1,030). Package bands and dates are sample data.</p>
  </div>
 </section>`;
}
function drawList(){
 const L=filtered(),pages=Math.max(1,Math.ceil(L.length/PER));if(F.page>pages)F.page=pages;
 const P=L.slice((F.page-1)*PER,F.page*PER);
 $('#res').innerHTML=`<b class="num">${L.length}</b> roles${F.q?` for “${F.q.replace(/</g,'&lt;')}”`:''}`;
 const chips=[...[...F.lv].map(v=>['lv',v]),...[...F.city].map(v=>['city',v]),...[...F.fn].map(v=>['fn',v]),...[...F.mode].map(v=>['mode',v]),...[...F.type].map(v=>['type',v]),...[...F.ind].map(v=>['ind',v]),...(F.pk?[['pk','Package shown']]:[]),...(F.q?[['q','“'+F.q+'”']]:[])];
 $('#chips').innerHTML=chips.map(([g,v])=>`<button class="chip-x" data-rm="${g}" data-v="${v.replace(/"/g,'&quot;')}">${v}<i>×</i></button>`).join('');
 $('#list').innerHTML=P.length?P.map((j,k)=>{const b=fmtBand(j);return `<article class="jrow" style="animation-delay:${k*35}ms" data-go="${j.id}" tabindex="0" ${k===0?'data-n="jrow"':''}>
  ${markOf(j)}
  <div style="min-width:0"><h3>${j.t}</h3><div class="meta"><span>${j.conf?'Confidential · Recruiter engaged':j.co}</span><span>·</span><span>${j.city}${j.ctry&&j.city!==j.ctry?', '+j.ctry:''}</span><span>·</span><span>${ago(j.d)}</span></div><div class="tgs">${lvlTag(j.lvl)}<span class="tag">${j.fn}</span><span class="tag">${j.mode}</span>${j.type==='Contract'?'<span class="tag">Contract</span>':''}</div></div>
  <div class="pk num"><b>${b||'Disclosed at shortlist'}</b><small>${b?'per month':'Open for discussion'}</small></div>
  <div class="act"><button class="save" aria-label="Save ${j.t}" aria-pressed="${saved.has(j.i)}" data-save="${j.i}">${I.save}</button><button class="btn btn-g btn-sm ${applied.has(j.i)?'done-b':''}" data-apply="${j.i}">${applied.has(j.i)?'Applied ✓':me?'Apply in 1 click':'Apply via Concierge'}</button></div>
 </article>`}).join(''):`<div class="empty"><b>No roles match these filters</b>Remove a filter, or <a href="#upload-cv" style="color:var(--green-t);font-weight:500">upload your CV</a> and we'll match you when one opens.</div>`;
 $('#pager').innerHTML=pages>1?`<button data-pg="${F.page-1}" ${F.page===1?'disabled':''} aria-label="Previous page">←</button>${Array.from({length:pages},(_,i)=>`<button data-pg="${i+1}" aria-current="${i+1===F.page}">${i+1}</button>`).join('')}<button data-pg="${F.page+1}" ${F.page===pages?'disabled':''} aria-label="Next page">→</button>`:'';
 $('#oneclickBar').innerHTML=me?`<span class="oc-ic">${I.ck}</span><div><b>Signed in as ${me.name}. One-click apply is on.</b><span>Your CV, notice period and preferences are attached to every application automatically.</span></div><div class="oc-a"><a href="#sign-in" class="btn btn-o btn-sm">Edit profile</a></div>`:`<span class="oc-ic">${I.bolt}</span><div><b>Fill in your details once. Apply to any role in one click.</b><span>Create a free profile with your CV, notice period and target markets, and every application after that takes a single tap.</span></div><div class="oc-a"><a href="#sign-up" class="btn btn-g btn-sm">Create free profile</a><a href="#sign-in" class="btn btn-o btn-sm">Sign in</a></div>`;
 if(dnOn)setTimeout(drawPins,60);
}
function bindJobs(){
 $('#sort').value=F.sort;
 $('#js').onsubmit=e=>{e.preventDefault();F.q=$('#jq').value.trim();F.page=1;drawList()};
 $('#jq').oninput=e=>{F.q=e.target.value.trim();F.page=1;drawList()};
 $('#side').onclick=e=>{const b=e.target.closest('.fsum');if(!b)return;const g=b.parentElement,o=!g.classList.contains('open');g.classList.toggle('open',o);b.setAttribute('aria-expanded',o)};
 $('#side').onchange=e=>{const t=e.target;if(t.dataset.f){t.checked?F[t.dataset.f].add(t.value):F[t.dataset.f].delete(t.value);const c=$(`[data-fc="${t.dataset.f}"]`);if(c)c.textContent=F[t.dataset.f].size||''}if(t.id==='pkf')F.pk=t.checked;F.page=1;drawList()};
 $('#mkAlert').onclick=()=>{ALERTS.unshift({q:F.q||'All roles',loc:F.city.size?[...F.city].join(', '):'All GCC',f:'Daily',ch:'Email'});ALERTS.length=Math.min(ALERTS.length,5);toast('Job alert created. You will get matching roles daily by email.')};
 $('#clr').onclick=()=>{$$('.fcnt').forEach(c=>c.textContent='');F.lv.clear();F.city.clear();F.fn.clear();F.mode.clear();F.type.clear();F.ind.clear();F.pk=false;F.q='';$('#jq').value='';$$('#side input').forEach(i=>i.checked=false);F.page=1;drawList()};
 $('#sort').onchange=e=>{F.sort=e.target.value;drawList()};
 $('#chips').onclick=e=>{const b=e.target.closest('[data-rm]');if(!b)return;const g=b.dataset.rm,v=b.dataset.v;if(g==='pk'){F.pk=false;$('#pkf').checked=false}else if(g==='q'){F.q='';$('#jq').value=''}else{F[g].delete(v);const i=$$(`#side input[data-f="${g}"]`).find(x=>x.value===v);if(i)i.checked=false}drawList()};
 $('#pager').onclick=e=>{const b=e.target.closest('[data-pg]');if(!b||b.disabled)return;F.page=+b.dataset.pg;drawList();scrollTo({top:$('.jl-g').offsetTop-80,behavior:reduce?'auto':'smooth'})};
 $('#mf').onclick=()=>{$('#side').classList.add('open');$('#scrim').classList.add('on')};
 $('#sfx').onclick=closeAll;
 drawList();
}

/* JOB DETAIL */
function jobDetail(j){
 const b=fmtBand(j),sim=JOBS.filter(x=>x!==j&&(x.fn===j.fn||x.lvl===j.lvl)).slice(0,3);
 const rep={Leadership:'the Board and Group CEO','Senior Management':'the Chief Executive Officer','Mid-Level':'the Head of Department','Entry-Level':'the Team Lead'}[j.lvl];
 return `<section class="wrap" style="padding-top:28px">
 <div class="crumb"><a href="#home">Home</a><span>/</span><a href="#jobs">Find Jobs</a><span>/</span><span>${j.t}</span></div>
 <div class="jd-g">
  <div>
   <div class="jd-h">${markOf(j)}<div><h1>${j.t}</h1><div class="jd-meta"><span class="tag">${j.conf?I.lock.replace('<svg','<svg width="13" height="13"')+' Confidential · Recruiter engaged':j.co}</span>${lvlTag(j.lvl)}<span class="tag">${I.pin} ${j.city}</span><span class="tag">Posted ${ago(j.d).toLowerCase()}</span></div></div></div>
   <div class="facts num"><div><span>Package</span><b>${b?b+' / mo':'At shortlist'}</b></div><div><span>Function</span><b>${j.fn}</b></div><div><span>Reports to</span><b>${j.lvl==='Leadership'?'Board / CEO':j.lvl==='Senior Management'?'CEO':'Head of Dept.'}</b></div><div><span>Contract</span><b>Full-time</b></div></div>
   <div class="prose">
    <div><h2>About the role</h2><p>${j.conf?'Our client, a leading regional group,':j.co} is hiring a ${j.t} based in ${j.city}. Reporting to ${rep}, you will lead the ${j.fn.toLowerCase()} agenda across the business and shape its next phase of growth in the GCC.</p></div>
    <div><h2>What you'll do</h2><ul><li>Set and own the ${j.fn.toLowerCase()} strategy, aligned with the group's growth plan.</li><li>Lead and develop a high-performing team across multiple markets.</li><li>Partner with the executive committee on major decisions and transformation programmes.</li><li>Build strong relationships with regulators, partners and key stakeholders in the region.</li></ul></div>
    <div><h2>What you bring</h2><ul><li>${j.lvl==='Leadership'?'15+':j.lvl==='Senior Management'?'12+':'7+'} years of experience, with significant time in the GCC.</li><li>A track record of measurable impact at a comparable scale.</li><li>Strong executive presence and stakeholder management.</li><li>Arabic is an advantage.</li></ul></div>
    <div data-n="process"><h2>What happens after you apply</h2><div class="tl">
     <div><i>1</i><p><b>Concierge review · within 48 hours</b><span>A Khaleej Careers consultant reviews your profile against the brief.</span></p></div>
     <div><i>2</i><p><b>Positioning call · day 3–5</b><span>If there's a fit, we call you to shape how you're presented.</span></p></div>
     <div><i>3</i><p><b>Introduction to the recruiter · week 1–2</b><span>We present you directly. Confidential roles are revealed at this stage.</span></p></div>
     <div><i>4</i><p><b>Interviews and offer</b><span>We stay with you through interviews and negotiation. If it's not a fit, we tell you.</span></p></div>
    </div></div>
    <p class="sample">Role description and process timings are sample content for this concept.</p>
   </div>
  </div>
  <aside class="apply-card" data-n="apply-card">
   <div><span class="small">Monthly package</span><div class="pkg num">${b||'Open for discussion'}</div>${b?'<span class="small">Tax-free, plus allowances</span>':'<span class="small">Disclosed at shortlist</span>'}</div>
   <button class="btn btn-g" data-apply="${j.i}">Apply via Concierge <span class="ar">→</span></button>
   <button class="btn btn-o" data-save="${j.i}" aria-pressed="${saved.has(j.i)}">${saved.has(j.i)?'Saved':'Save role'}</button>
   <div class="concierge"><span class="av">KC</span><span>A dedicated consultant handles your application and replies within 48 hours.</span></div>
   <div><div class="row"><span>Location</span><b style="font-weight:500">${j.city}${j.ctry&&j.city!==j.ctry?', '+j.ctry:''}</b></div><div class="row"><span>Level</span><b style="font-weight:500">${j.lvl}</b></div><div class="row"><span>Employer</span><b style="font-weight:500">${j.conf?'Confidential':j.co}</b></div></div>
  </aside>
 </div>
 <div class="mbar"><div class="num"><b>${b||'Package at shortlist'}</b><small>${b?'per month':'Open for discussion'}</small></div><button class="btn btn-g" data-apply="${j.i}">Apply via Concierge</button></div>
 <div class="sim"><div class="row-h"><h2 style="font-size:28px">Similar roles</h2><a href="#jobs" class="btn btn-o btn-sm">All roles →</a></div><div class="jgrid" style="margin-top:24px">${sim.map(jobCard).join('')}</div></div>
 </section>`;
}

/* APPLY DRAWER */
let me=null;const applied=new Set();
function oneClick(i){const j=JOBS[i];if(applied.has(i)){toast('You already applied to this role');return}applied.add(i);$$(`[data-apply="${i}"]`).forEach(b=>{b.textContent='Applied ✓';b.classList.add('done-b')});toast(`Applied to ${j.t} with your saved profile. Reply within 48 hours.`)}
function openApply(i){
 if(me){oneClick(i);return}
 const j=JOBS[i];const d=$('#drawer');
 d.innerHTML=`<div class="dr-h" data-n="drawer"><div><h3 id="drT">Apply via Concierge</h3><p>${j.t} · ${j.conf?'Confidential':j.co} · ${j.city}</p></div><button class="x" data-close aria-label="Close">${I.x}</button></div>
 <form class="dr-b" id="apf" novalidate>
  <a href="#sign-in" class="oc-mini" data-close>${I.bolt}<span><b>Applying to more than one role?</b> Sign in or create a profile and apply in one click next time.</span></a>
  <div class="two"><div class="fld"><label for="a1">First name</label><input id="a1" autocomplete="given-name" required><div class="er">Enter your first name</div></div><div class="fld"><label for="a2">Last name</label><input id="a2" autocomplete="family-name" required><div class="er">Enter your last name</div></div></div>
  <div class="fld"><label for="a3">Email address</label><input id="a3" type="email" autocomplete="email" placeholder="you@company.com" required><div class="er">Enter a valid email, like you@company.com</div></div>
  <div class="fld"><label for="a4">Phone number</label><input id="a4" type="tel" autocomplete="tel" placeholder="+971 50 123 4567" required><div class="er">Enter a phone number with country code</div></div>
  <div class="fld"><label>Resume</label><label class="drop" id="drop" for="a5">${I.up}<b>Drop your CV here or browse</b><span class="small">PDF or Word, up to 10 MB</span><input type="file" id="a5" accept=".pdf,.doc,.docx"></label><div class="er" id="fer" style="display:none">Add your CV to continue</div></div>
  <div class="fld"><label for="a6">Message <em>(optional)</em></label><textarea id="a6" placeholder="Notice period, current package, anything we should know"></textarea></div>
  <p class="small">Your details go only to the Khaleej Careers concierge. We never share your CV without asking you first.</p>
 </form>
 <div class="dr-f"><span class="small">Reply within 48 hours</span><button class="btn btn-g" form="apf" type="submit">Submit application</button></div>`;
 openDrawer();
 const f=$('#a5'),dp=$('#drop');
 const setF=file=>{if(!file)return;dp.classList.add('has');dp.innerHTML=`<span style="display:flex;gap:12px;align-items:center">${I.doc.replace('<svg','<svg width="26" height="26"')}<span><b>${file.name.replace(/</g,'')}</b><br><span class="small">${(file.size/1024).toFixed(0)} KB · ready</span></span></span>`;dp.dataset.ok=1;$('#fer').style.display='none'};
 f.onchange=()=>setF(f.files[0]);
 ['dragenter','dragover'].forEach(ev=>dp.addEventListener(ev,e=>{e.preventDefault();dp.classList.add('ov')}));
 ['dragleave','drop'].forEach(ev=>dp.addEventListener(ev,e=>{e.preventDefault();dp.classList.remove('ov')}));
 dp.addEventListener('drop',e=>setF(e.dataTransfer.files[0]));
 $('#apf').onsubmit=e=>{e.preventDefault();let ok=true;
  [['a1',v=>v],['a2',v=>v],['a3',v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)],['a4',v=>v.replace(/\D/g,'').length>=8]].forEach(([id,t])=>{const el=$('#'+id),bad=!t(el.value.trim());el.parentElement.classList.toggle('bad',bad);if(bad&&ok){el.focus();ok=false}});
  if(!dp.dataset.ok){$('#fer').style.display='block';ok=false}
  if(!ok)return;
  const name=$('#a1').value.trim().replace(/</g,'');
  $('.dr-b').outerHTML=`<div class="dr-b"><div class="done"><span class="ck">${I.ck}</span><h3 style="font-size:24px">Thank you, ${name}.</h3><p class="small" style="max-width:36ch">Your application for ${j.t} is with our concierge team. Here's what happens next.</p>
   <div class="tl"><div><i>1</i><p><b>Concierge review</b><span>Within 48 hours</span></p></div><div><i>2</i><p><b>Positioning call</b><span>If there's a fit, day 3–5</span></p></div><div><i>3</i><p><b>Introduction to the recruiter</b><span>Week 1–2</span></p></div></div></div></div>`;
  $('.dr-f').innerHTML=`<a href="#upload-cv" class="btn btn-o" data-close>Create a profile</a><button class="btn btn-g" data-close>Done</button>`;
 };
}
function openDrawer(){$('#drawer').classList.add('on');$('#scrim').classList.add('on');document.body.style.overflow='hidden';setTimeout(()=>$('#drawer .x')?.focus(),300);if(dnOn)setTimeout(drawPins,500)}
function closeAll(){$('#drawer').classList.remove('on');$('#scrim').classList.remove('on');$('#side')?.classList.remove('open');document.body.style.overflow='';if(dnOn)setTimeout(drawPins,500)}

/* SOLUTIONS OVERVIEW */
function solutions(){
 const rows=[['Best for',...SV.map(s=>s.best)],['Resume rewrite','y','n','n','n','Multiple versions'],['LinkedIn optimisation','n','y','n','n','Executive level'],['Interview coaching','n','n','y','n','n'],['Recruiter & headhunter access','n','n','n','y','Dedicated'],['Hidden job market','n','n','n','y','y'],['Personal brand & narrative','n','n','n','n','y'],['Price','$199','$189','$119','$239','$1,229']];
 return `<section class="ph"><div class="wrap"><div class="crumb"><a href="#home">Home</a><span>/</span><span>Career Solutions</span></div><h1>Five services. One strategic objective.</h1><p class="lede">Each engagement is built around positioning, visibility and access, not volume. Delivered by talent-acquisition experts who hire across the GCC.</p></div></section>
 <section class="wrap" style="padding-top:40px">
  <div class="svgrid">${SV.filter(s=>!s.lead).map(s=>`<a class="svc rv" href="#${s.id}"><span class="ic">${s.ic}</span><div><h3>${s.n}</h3><p style="margin-top:6px">${s.card}</p></div><div class="ft"><b class="num">$${s.price}</b><span>Details →</span></div></a>`).join('')}${leadBlock()}</div>
  <div class="finder rv" data-n="finder"><div><p class="kicker">Not sure which one?</p><h2 class="h2" style="font-size:clamp(26px,3vw,36px)">Two questions, one recommendation.</h2>
   <div class="fq" style="margin-top:24px"><div><h4>Your experience</h4><div class="opts" id="fx">${['0–4 yrs','4–8 yrs','8–15 yrs','15+ yrs'].map((x,i)=>`<button type="button" data-v="${i}" aria-pressed="${i===2}">${x}</button>`).join('')}</div></div>
   <div><h4>What do you need most?</h4><div class="opts" id="fg">${['A stronger CV','To be found on LinkedIn','To prepare for an interview','Access to hidden roles','A complete senior move'].map((x,i)=>`<button type="button" data-v="${i}" aria-pressed="${i===3}">${x}</button>`).join('')}</div></div></div></div>
   <div id="rec"></div></div>
  <h2 class="h2 rv" style="margin-top:88px;font-size:clamp(26px,3vw,36px)">Compare side by side</h2>
  <div class="cmp-wrap rv" data-n="compare"><table class="cmp"><thead><tr><th></th>${SV.map(s=>`<th class="${s.lead?'hl':''}">${s.n}</th>`).join('')}</tr></thead><tbody>
  ${rows.map(r=>`<tr><th>${r[0]}</th>${r.slice(1).map((c,i)=>`<td class="${c==='y'?'y':c==='n'?'n':''} ${i===4?'hl':''} num">${c==='y'?I.ck.replace('<svg','<svg width="18" height="18"'):c==='n'?'—':c}</td>`).join('')}</tr>`).join('')}
  </tbody></table></div>
 </section>`;
}
function bindFinder(){
 const go=()=>{const x=+$('#fx [aria-pressed="true"]').dataset.v,g=+$('#fg [aria-pressed="true"]').dataset.v;
  let s=[0,1,2,3,4][g];if(g===4||(x===3&&g!==2))s=4;const S=SV[s];
  $('#rec').innerHTML=`<div class="rec"><span class="tag gr">Recommended for you</span><h3>${S.n}</h3><p class="small" style="font-size:15px">${S.sub}</p><ul style="list-style:none;padding:0;margin:4px 0 0;display:grid;gap:8px;font-size:14.5px">${S.inc.slice(0,3).map(i=>`<li style="display:flex;gap:10px"><span style="color:var(--green-t);width:16px;flex:none;margin-top:3px">${I.ck}</span>${i}</li>`).join('')}</ul><div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:12px;flex-wrap:wrap"><b class="num" style="font-size:26px">$${S.price.toLocaleString()}</b><a href="#${S.id}" class="btn btn-g">View ${S.n} →</a></div></div>`};
 ['#fx','#fg'].forEach(id=>$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;$$(id+' button').forEach(x=>x.setAttribute('aria-pressed',x===b));go()});go();
}

/* SERVICE PAGE */
const LVLS=['0–4 yrs','4–8 yrs','8–15 yrs','15+ yrs'];let lvlSel=2;
function service(s){
 const i=svIdx(s.id),prev=SV[(i+4)%5],next=SV[(i+1)%5];
 const faq=[['How long does it take?',`Most clients receive their first deliverable within 5 working days of the intake. ${s.lead?'Leadership Aid runs over 8–12 weeks with your advisor.':''}`],['Who works on my profile?','A consultant with talent-acquisition experience in the GCC, with review from senior recruiters who hire in the region.'],['Is my search kept confidential?','Yes. We never share your details with an employer or recruiter without your approval.'],['What if I am not satisfied?','Refinement rounds are included. If something still is not right, talk to us and we will make it right.']];
 return `<section class="wrap" style="padding-top:28px">
 <div class="crumb"><a href="#home">Home</a><span>/</span><a href="#solutions">Career Solutions</a><span>/</span><span>${s.n}</span></div>
 <div class="sv-g">
  <div>
   <div class="sv-hero">${s.lead?'<span class="tag au">For leaders · Senior & C-suite</span>':`<span class="tag gr">Career solution ${i+1} of 5</span>`}<h1>${s.n}</h1><p class="lede">${s.sub}</p></div>
   <div class="prose" style="margin-top:40px">
    <div>${s.body.map(p=>`<p>${p}</p>`).join('')}</div>
    <div><h2>What's included</h2><div class="incl">${s.inc.map(x=>`<div class="rv">${I.ck}<b>${x}</b></div>`).join('')}</div></div>
    <div data-n="proc-s"><h2>How it works</h2><div class="proc">${s.proc.map(p=>`<div class="rv"><b>${p[0]}</b><span>${p[1]}</span></div>`).join('')}</div></div>
    <div data-n="faq"><h2>Questions</h2><div class="faq">${faq.map((f,k)=>`<details ${k===0?'open':''}><summary>${f[0]}<i>+</i></summary><p>${f[1]}</p></details>`).join('')}</div></div>
    <p class="sample">"How it works" timings and FAQ answers are sample content for this concept.</p>
   </div>
  </div>
  <aside class="buy ${s.lead?'ld':''}" data-n="buy">
   <h4>${s.lead?'For leaders':'Select your experience'}</h4>
   ${s.lead?'':`<div class="seg" id="seg" data-n="seg">${LVLS.map((l,k)=>`<button type="button" aria-pressed="${k===lvlSel}" data-k="${k}">${l}</button>`).join('')}</div>`}
   <div><div class="price-big num"><b id="pr">$${s.price.toLocaleString()}</b><small>${s.lead?'One-time investment':'one-time'}</small></div><span class="small" style="${s.lead?'color:#B4BAD0':''}">Inclusive of all taxes</span></div>
   <ul>${s.inc.map(x=>`<li>${I.ck}<span>${x}</span></li>`).join('')}</ul>
   <button class="btn ${s.lead?'btn-w':'btn-g'}" id="buy" type="button">${s.lead?'Book a confidential call':'Buy now'} <span class="ar">→</span></button>
   <div class="secure">${I.lock}100% safe and secure payments with Khaleej Careers</div>
  </aside>
 </div>
 <div class="mbar"><div class="num"><b>$${s.price.toLocaleString()}</b><small>Inclusive of all taxes</small></div><button class="btn btn-g" type="button" id="buy2">${s.lead?'Book a call':'Buy now'}</button></div>
 <div class="pn"><a href="#${prev.id}"><span>← Previous</span><b>${prev.n}</b></a><a href="#${next.id}"><span>Next →</span><b>${next.n}</b></a></div>
 </section>`;
}
function bindService(s){
 const seg=$('#seg');if(seg)seg.onclick=e=>{const b=e.target.closest('button');if(!b)return;lvlSel=+b.dataset.k;$$('#seg button').forEach(x=>x.setAttribute('aria-pressed',x===b));const p=$('#pr');p.animate?.([{transform:'translateY(4px)',opacity:.3},{transform:'none',opacity:1}],{duration:300,easing:'ease-out'});};
 $('#buy').onclick=()=>openBuy(s);$('#buy2').onclick=()=>openBuy(s);
}
function openBuy(s){
 const d=$('#drawer');
 d.innerHTML=`<div class="dr-h"><div><h3 id="drT">${s.lead?'Book a confidential call':'Checkout'}</h3><p>${s.n}${s.lead?'':' · '+LVLS[lvlSel]+' experience'}</p></div><button class="x" data-close aria-label="Close">${I.x}</button></div>
 <form class="dr-b" id="bf" novalidate>
  <div style="display:flex;justify-content:space-between;align-items:baseline;padding:16px;border-radius:14px;background:var(--soft)"><span>${s.n}</span><b class="num" style="font-size:22px">$${s.price.toLocaleString()}</b></div>
  <div class="two"><div class="fld"><label for="b1">Full name</label><input id="b1" autocomplete="name"><div class="er">Enter your name</div></div><div class="fld"><label for="b2">Email</label><input id="b2" type="email" autocomplete="email"><div class="er">Enter a valid email</div></div></div>
  <div class="fld"><label for="b3">Current role</label><input id="b3" placeholder="e.g. Head of Finance"></div>
  <div class="fld"><label for="b4">Target market</label><select id="b4"><option value="UAE">UAE</option><option value="Saudi Arabia">Saudi Arabia</option><option value="Qatar">Qatar</option><option value="Oman">Oman</option><option value="Bahrain">Bahrain</option><option value="Kuwait">Kuwait</option><option value="Open to all GCC">Open to all GCC</option></select></div>
  <p class="small">${s.lead?'Your advisor will call you within one working day to confirm fit before any payment.':'Payment is taken on the next step by our secure payment provider. Not connected in this concept.'}</p>
 </form>
 <div class="dr-f"><span class="secure">${I.lock}Secure</span><button class="btn btn-g" form="bf" type="submit">${s.lead?'Request call':'Continue to payment'}</button></div>`;
 openDrawer();
 $('#bf').onsubmit=e=>{e.preventDefault();let ok=true;[['b1',v=>v],['b2',v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)]].forEach(([id,t])=>{const el=$('#'+id),bad=!t(el.value.trim());el.parentElement.classList.toggle('bad',bad);if(bad)ok=false});if(!ok)return;
  $('.dr-b').outerHTML=`<div class="dr-b"><div class="done"><span class="ck">${I.ck}</span><h3 style="font-size:24px">${s.lead?'Request received':'Almost there'}</h3><p class="small" style="max-width:38ch">${s.lead?'Your advisor will call you within one working day.':'In the live site, this is where the secure payment page opens.'}</p></div></div>`;
  $('.dr-f').innerHTML=`<span></span><button class="btn btn-g" data-close>Done</button>`};
}

/* ABOUT */
function about(){return `<section class="ph"><div class="wrap"><div class="crumb"><a href="#home">Home</a><span>/</span><span>About us</span></div><h1 style="max-width:18ch">Built around people who take their careers seriously.</h1></div></section>
<section class="wrap"><div class="about-g">
 <div class="rv"><p>Khaleej Careers was founded in 2021 to support people who are serious about building and growing their careers. What started as a small initiative has grown into a trusted career support platform, working with professionals across MENA and Southeast Asia.</p><p>We work with people at different stages. Some are just starting out, some are looking for a change, and others are stepping into senior roles. Wherever someone stands, we give clear and honest support.</p><p>Everything we do is practical and personal. We refine resumes, improve LinkedIn profiles, manage applications and prepare candidates for interviews.</p></div>
 <div class="figs rv"><div><b>2021</b><span>Founded</span></div><div><b>MENA</b><span>Region focus</span></div><div><b>Senior+</b><span>Specialisation</span></div></div>
</div>
<div class="vals"><div class="rv"><h3>Honest support</h3><p>We tell you where you stand, including when a role is not the right fit.</p></div><div class="rv"><h3>Positioning over volume</h3><p>Fewer, better applications in front of the people who decide.</p></div><div class="rv"><h3>Discretion by default</h3><p>Your search stays confidential until you choose otherwise.</p></div></div>
<p class="sample" style="margin-top:14px">The three principles are suggested copy for this concept.</p>
<div class="cta-band rv" style="margin-top:72px"><div><h2>A support system for your next step.</h2></div><div class="acts"><a href="#upload-cv" class="btn btn-g">Upload your CV</a><a href="#contact" class="btn btn-o">Talk to us</a></div></div>
</section>`}

/* CONTACT */
function contact(){return `<section class="ph"><div class="wrap"><div class="crumb"><a href="#home">Home</a><span>/</span><span>Contact</span></div><h1>Talk to our team</h1><p class="lede">Questions about a role, a service or your search. We usually reply within one working day.</p></div></section>
<section class="wrap"><div class="ct-g">
 <div class="ct-list" data-n="contact">
  <div class="ct-item"><span class="ic">${I.mail}</span><div><span>Email</span><b id="ce">info@khaleejcareers.com</b></div><button class="btn btn-o btn-sm" data-copy="#ce">Copy</button></div>
  <div class="ct-item"><span class="ic">${I.phone}</span><div><span>Phone</span><b id="cph">+91 90389 70462</b></div><button class="btn btn-o btn-sm" data-copy="#cph">Copy</button></div>
  <div class="ct-item"><span class="ic">${I.globe}</span><div><span>Region</span><b>GCC · Middle East</b></div></div>
 </div>
 <form class="formc" id="cf" novalidate>
  <div class="two"><div class="fld"><label for="c1">Name</label><input id="c1" autocomplete="name"><div class="er">Enter your name</div></div><div class="fld"><label for="c2">Email</label><input id="c2" type="email" autocomplete="email"><div class="er">Enter a valid email</div></div></div>
  <div class="fld"><label for="c3">Phone <em>(optional)</em></label><input id="c3" type="tel" autocomplete="tel"></div>
  <div class="fld"><label for="c4">How can we help?</label><select id="c4"><option value="A job I saw">A job I saw</option><option value="Choosing a service">Choosing a service</option><option value="Leadership Aid">Leadership Aid</option><option value="Something else">Something else</option></select></div>
  <div class="fld"><label for="c5">Message</label><textarea id="c5"></textarea><div class="er">Write a short message</div></div>
  <button class="btn btn-g" type="submit">Send message</button>
  <div class="concierge" id="cok" hidden><span class="av">${I.ck.replace('<svg','<svg width="16" height="16"')}</span><span>Message sent. We'll reply within one working day.</span></div>
 </form>
</div></section>`}
function bindContact(){$('#cf').onsubmit=e=>{e.preventDefault();let ok=true;[['c1',v=>v],['c2',v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)],['c5',v=>v]].forEach(([id,t])=>{const el=$('#'+id),bad=!t(el.value.trim());el.parentElement.classList.toggle('bad',bad);if(bad)ok=false});if(ok)$('#cok').hidden=false}}

/* UPLOAD CV */
let up={step:0,file:null,fn:new Set(['Human Resources']),geo:new Set(['UAE','KSA'])};
function upload(){return `<section class="wrap up-g" style="padding-top:40px">
 <div class="crumb"><a href="#home">Home</a><span>/</span><span>Upload CV</span></div>
 <h1 style="font-size:clamp(32px,4vw,48px);letter-spacing:-.035em;margin-top:14px">Upload your CV</h1>
 <p class="lede">Share your profile once. We capture your experience, role focus and target geography, then match you to the right mandates.</p>
 <div class="stepper" id="stp" data-n="stepper">${['Your CV','Role focus','Done'].map((s,i)=>`<div class="${i<=up.step?'on':''}"><i></i>${s}</div>`).join('')}</div>
 <div class="upcard" id="upc"></div>
</section>`}
function drawUp(){
 $$('#stp>div').forEach((d,i)=>d.classList.toggle('on',i<=up.step));
 const c=$('#upc');
 if(up.step===0){c.innerHTML=`<label class="drop ${up.file?'has':''}" id="ud" for="uf" style="padding:40px">${up.file?`<span style="display:flex;gap:12px;align-items:center">${I.doc.replace('<svg','<svg width="28" height="28"')}<span><b>${up.file}</b><br><span class="small">Ready</span></span></span>`:`${I.up}<b>Drop your CV here or browse</b><span class="small">PDF or Word, up to 10 MB</span>`}<input type="file" id="uf" accept=".pdf,.doc,.docx"></label>
  <div class="two"><div class="fld"><label for="u1">Full name</label><input id="u1" autocomplete="name"></div><div class="fld"><label for="u2">Email</label><input id="u2" type="email" autocomplete="email"></div></div>
  <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><span class="small">${I.lock.replace('<svg','<svg width="13" height="13" style="vertical-align:-2px"')} Private. Never shared without your approval.</span><button class="btn btn-g" id="un" type="button">Continue →</button></div>`;
  const f=$('#uf'),dp=$('#ud');const set=x=>{if(!x)return;up.file=x.name.replace(/</g,'');drawUp()};f.onchange=()=>set(f.files[0]);
  ['dragenter','dragover'].forEach(ev=>dp.addEventListener(ev,e=>{e.preventDefault();dp.classList.add('ov')}));['dragleave','drop'].forEach(ev=>dp.addEventListener(ev,e=>{e.preventDefault();dp.classList.remove('ov')}));dp.addEventListener('drop',e=>set(e.dataTransfer.files[0]));
  $('#un').onclick=()=>{if(!up.file){toast('Add your CV to continue');return}up.step=1;drawUp()};
 }else if(up.step===1){const fns=['Human Resources','Finance','Strategy','Marketing','Operations','Technology','Supply Chain','General Management'],geo=['UAE','KSA','Qatar','Oman','Bahrain','Kuwait'];
  c.innerHTML=`<div><h4 style="font-size:15px;margin-bottom:10px">Which functions?</h4><div class="multi" id="mfn">${fns.map(x=>`<button type="button" aria-pressed="${up.fn.has(x)}">${x}</button>`).join('')}</div></div>
  <div><h4 style="font-size:15px;margin-bottom:10px">Where would you work?</h4><div class="multi" id="mgeo">${geo.map(x=>`<button type="button" aria-pressed="${up.geo.has(x)}">${x}</button>`).join('')}</div></div>
  <div class="two"><div class="fld"><label for="u3">Level</label><select id="u3"><option value="Senior Management">Senior Management</option><option value="Leadership">Leadership</option><option value="Mid-Level">Mid-Level</option><option value="Entry-Level">Entry-Level</option></select></div><div class="fld"><label for="u4">Notice period</label><select id="u4"><option value="1 month">1 month</option><option value="2 months">2 months</option><option value="3 months">3 months</option><option value="Immediately">Immediately</option></select></div></div>
  <div style="display:flex;justify-content:space-between;gap:12px"><button class="btn btn-o" id="ub" type="button">← Back</button><button class="btn btn-g" id="un" type="button">Finish</button></div>`;
  [['#mfn',up.fn],['#mgeo',up.geo]].forEach(([id,set])=>$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=b.textContent;set.has(v)?set.delete(v):set.add(v);b.setAttribute('aria-pressed',set.has(v))});
  $('#ub').onclick=()=>{up.step=0;drawUp()};$('#un').onclick=()=>{up.step=2;drawUp()};
 }else{const m=JOBS.filter(j=>up.fn.has(j.fn)).slice(0,3);
  c.innerHTML=`<div class="done" style="padding-top:8px"><span class="ck">${I.ck}</span><h3 style="font-size:26px">Your profile is in.</h3><p class="small" style="max-width:44ch;font-size:15px">A consultant will review it within 48 hours. Meanwhile, these mandates match your focus.</p></div>
  <div style="display:grid;gap:10px">${m.map(j=>`<a href="#${j.id}" style="display:flex;gap:14px;align-items:center;padding:14px;border:1px solid var(--line);border-radius:14px">${markOf(j)}<span style="flex:1;min-width:0"><b style="font-weight:500">${j.t}</b><br><span class="small">${j.conf?'Confidential':j.co} · ${j.city}</span></span><span class="small">View →</span></a>`).join('')||'<p class="small">We\'ll alert you as soon as a matching role opens.</p>'}</div>
  <div style="display:flex;justify-content:center"><a href="#jobs" class="btn btn-g">Browse all roles</a></div>`}
 if(dnOn)setTimeout(drawPins,60);
}

function auth(up){return `<section class="wrap auth-g">
 <div class="auth-l rv"><p class="kicker">${up?'Create your profile':'Welcome back'}</p><h1>${up?'Fill in your details once. Apply in one click.':'Sign in to apply in one click.'}</h1>
  <ul class="auth-pts">${['Your CV and details are saved for every application','Track every application and concierge update in one place','Get matched to confidential mandates before they are advertised'].map(x=>`<li>${I.ck}<span>${x}</span></li>`).join('')}</ul></div>
 <div class="formc auth-c rv" data-n="auth">
  <div class="seg2" role="tablist"><a href="#sign-in" aria-selected="${!up}">Sign in</a><a href="#sign-up" aria-selected="${up}">Create profile</a></div>
  <button type="button" class="btn btn-o sso" data-sso="LinkedIn"><svg viewBox="0 0 24 24" width="18" height="18"><rect width="24" height="24" rx="5" fill="#0A66C2"/><path d="M7 10v7M7 7v.01M11 17v-4a2 2 0 014 0v4M11 10v7" stroke="#fff" stroke-width="2" fill="none"/></svg>Continue with LinkedIn</button>
  <button type="button" class="btn btn-o sso" data-sso="Google"><svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="10" fill="none" stroke="#4285F4" stroke-width="3"/><path d="M12 12h9" stroke="#34A853" stroke-width="3"/></svg>Continue with Google</button>
  <div class="or"><span>or with email</span></div>
  <form id="af2" novalidate style="display:grid;gap:14px">
   ${up?`<div class="fld"><label for="s0">Full name</label><input id="s0" autocomplete="name"><div class="er">Enter your name</div></div>`:''}
   <div class="fld"><label for="s1">Email</label><input id="s1" type="email" autocomplete="email" placeholder="you@company.com"><div class="er">Enter a valid email, like you@company.com</div></div>
   ${up?`<div class="fld"><label for="s2">Phone <em>(optional)</em></label><input id="s2" type="tel" autocomplete="tel" placeholder="+971 50 123 4567"></div>
   <div class="fld"><label>CV <em>(you can add it later)</em></label><label class="drop" for="s3">${I.up}<b>Drop your CV or browse</b><span class="small">PDF or Word, up to 10 MB</span><input type="file" id="s3" accept=".pdf,.doc,.docx"></label></div>`:''}
   <button class="btn btn-g" type="submit">${up?'Create profile':'Send me a sign-in link'}</button>
  </form>
  <p class="small">${up?'Free for candidates. We never share your CV without asking you first.':'No password needed. We email you a secure link.'}</p>
 </div></section>`}
function bindAuth(up){
 const done=name=>{me={name,role:'Head of HR',city:'Dubai',lvl:'Leadership',fn:'Human Resources'};$('#siLink').textContent='My Dashboard';$('#siLink').href='#dashboard';toast(`Signed in as ${name}. One-click apply is on.`);setTimeout(()=>location.hash='dashboard',700)};
 $$('[data-sso]').forEach(b=>b.onclick=()=>done('Rania Haddad'));
 const f=$('#s3');if(f)f.onchange=()=>{const dp=f.closest('.drop');dp.classList.add('has');dp.querySelector('b').textContent=f.files[0].name.replace(/</g,'')};
 $('#af2').onsubmit=e=>{e.preventDefault();let ok=true;const chk=[['s1',v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)]];if(up)chk.unshift(['s0',v=>v]);
  chk.forEach(([id,t])=>{const el=$('#'+id),bad=!t(el.value.trim());el.parentElement.classList.toggle('bad',bad);if(bad)ok=false});if(!ok)return;
  done(up?$('#s0').value.trim().replace(/</g,''):$('#s1').value.trim().split('@')[0].replace(/[^a-z]/gi,' ').replace(/\b\w/g,c=>c.toUpperCase()))};
}
function legal(t){return `<section class="wrap legal"><div class="crumb"><a href="#home">Home</a><span>/</span><span>${t}</span></div><h1 style="font-size:clamp(32px,4vw,46px);margin-top:14px">${t}</h1><p>The existing ${t.toLowerCase()} text from your current site moves here unchanged, set in the same type styles as the rest of the site for easy reading.</p><p class="sample">Placeholder page in this concept.</p></section>`}

/* ---------- ROUTER ---------- */
const saved=new Set();
function route(){
 const h=(location.hash||'#home').slice(1)||'home';
 let html='',after=null,nav='';
 const j=JOBS.find(x=>x.id===h),s=SV.find(x=>x.id===h);
 if(h==='home'||h==='top'){html=home();after=bindHome}
 else if(h==='jobs'){html=jobs();after=bindJobs;nav='jobs'}
 else if(j){html=jobDetail(j);nav='jobs'}
 else if(h==='solutions'){html=solutions();after=bindFinder;nav='solutions'}
 else if(s){html=service(s);after=()=>bindService(s);nav='solutions'}
 else if(h==='about'){html=about();nav='about'}
 else if(h==='dashboard'&&!me){location.replace('#sign-in');return}
 else if(h==='dashboard'){html=dashboard();after=bindDash}
 else if(h==='companies'){html=companies();after=bindCompanies;nav='companies'}
 else if(h==='career-advice'){html=advice();nav='advice';after=()=>{$('#advC').onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('#advC button').forEach(x=>x.setAttribute('aria-pressed',x===b));const c=b.textContent;$$('.adv').forEach(a=>a.hidden=c!=='All'&&a.dataset.cat!==c)}}}
 else if(h==='employers'){html=employers();nav='employers'}
 else if(h==='contact'){html=contact();after=bindContact;nav='contact'}
 else if(h==='upload-cv'){html=upload();after=drawUp}
 else if(h==='sign-in'||h==='sign-up'){html=auth(h==='sign-up');after=()=>bindAuth(h==='sign-up')}
 else if({privacy:1,complaints:1,'terms-of-use':1,'terms-and-conditions':1}[h]){html=legal({privacy:'Privacy Policy',complaints:'Complaints','terms-of-use':'Terms of Use','terms-and-conditions':'Terms & Conditions'}[h])}
 else{html=home();after=bindHome}
 closeAll();$('#mnav').classList.remove('open');
 app.innerHTML=`<div class="pg">${html}</div>`;document.body.classList.toggle('is-home',!!$('.kh',app));
 document.body.classList.toggle('has-bar',!!$('.mbar',app));
 $$('.links [data-r]').forEach(a=>a.classList.toggle('on',a.dataset.r===nav));
 scrollTo({top:0,behavior:'auto'});
 after&&after();counters();reveal();if(dnOn)setTimeout(drawPins,120);
}
addEventListener('hashchange',route);

/* HOME BINDINGS */
let hTimer;
function bindHome(){
 $('#hs').onsubmit=e=>{e.preventDefault();['lv','city','fn','mode','type','ind'].forEach(k=>F[k].clear());F.q=$('#hq').value.trim();if($('#hl').value)F.city.add($('#hl').value);F.page=1;location.hash='jobs'};
 const tick=()=>$$('[data-tz]').forEach(el=>{try{el.textContent=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:el.dataset.tz}).format(new Date())}catch(e){}});tick();clearInterval(window.__tz);window.__tz=setInterval(tick,20000);
 const kS=$$('#kprS li'),kI=$('#kprImg');if(kS.length){const lit=()=>{if(!document.body.contains(kS[0]))return removeEventListener('scroll',lit);const h=innerHeight;kS.forEach(li=>{const r=li.getBoundingClientRect();li.classList.toggle('on',r.top<h*.62)});if(kI&&!reduce){const r=kI.parentElement.getBoundingClientRect();kI.style.transform=`translateY(${((r.top+r.height/2)-h/2)*-.06}px) scale(1.08)`}};addEventListener('scroll',lit,{passive:true});lit()}
 const ctr=()=>{const m=$('.kh-media'),kh=$('.kh'),h1=$('.kh h1'),ks=$('.kh .ks');if(!m||!kh)return;if(!matchMedia('(max-aspect-ratio:4/5)').matches){['--kx','top','bottom','inset'].forEach(p=>m.style.removeProperty(p));return}
  const K=kh.getBoundingClientRect(),S=K.height,W=K.width,hb=h1.getBoundingClientRect().bottom-K.top,st=ks.getBoundingClientRect().top-K.top;
  const gap=Math.max(38,Math.min(64,S*.06));let Hb=(st-14-hb-gap)/.727;Hb=Math.max(Hb,S*.5);const top=hb+gap-.093*Hb;
  m.style.inset='auto 0 auto 0';m.style.top=top+'px';m.style.height=Hb+'px';
  const dw=Math.max(W,1.5*Hb);const p=dw<=W?.5:(W/2-.655*dw)/(W-dw);m.style.setProperty('--kx',(Math.min(1,Math.max(0,p))*100).toFixed(1)+'%')};ctr();addEventListener('resize',ctr);setTimeout(ctr,700);document.fonts&&document.fonts.ready.then(ctr);
 const hq=$('#hq');if(hq&&matchMedia('(max-width:700px)').matches)hq.placeholder=T(innerWidth<400?'Search jobs':'Job, skill or company');
 const sc=$('.kh-scroll');if(sc)sc.onclick=e=>{e.preventDefault();$('#stages').scrollIntoView({behavior:reduce?'auto':'smooth'})};
 const kst=$('#kst');if(kst){kst.addEventListener('mouseover',e=>{const c=e.target.closest('.kst-c');if(c&&matchMedia('(hover:hover)').matches){$$('.kst-c').forEach(x=>x.classList.toggle('on',x===c))}});kst.addEventListener('mouseleave',()=>{if(matchMedia('(hover:hover)').matches)$$('.kst-c').forEach(x=>x.classList.remove('on'))});kst.onclick=e=>{const c=e.target.closest('.kst-c');if(!c)return;if(!c.classList.contains('on')){$$('.kst-c').forEach(x=>x.classList.toggle('on',x===c));return}['lv','city','fn','mode','type','ind'].forEach(k=>F[k].clear());F.q='';F.lv.add(c.dataset.st);F.page=1;location.hash='jobs'}}
 const klt=$('#klt');if(klt)klt.onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;$$('#klt button').forEach(x=>x.setAttribute('aria-pressed',x===b));const v=b.dataset.f;const L=v?JOBS.filter(j=>j.lvl===v):[0,6,2,8,1,3,10,5].map(i=>JOBS[i]);const box=$('#kjobs');box.classList.remove('swap');void box.offsetWidth;box.dataset.f=v;box.dataset.p=5;box.innerHTML=jobRows(L);startFeed();box.classList.add('swap')};
 startFeed();
 if('IntersectionObserver' in window&&!reduce){const io2=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');io2.unobserve(en.target)}}),{threshold:.18});$$('.rvs').forEach(el=>{el.classList.add('pend');io2.observe(el)})}
 const kacc=$('#kacc');if(kacc)kacc.onclick=e=>{const h=e.target.closest('.kac-h');if(!h)return;const it=h.parentElement,o=!it.classList.contains('open');$$('#kacc .kac').forEach(x=>{x.classList.toggle('open',x===it&&o);x.querySelector('.kac-h').setAttribute('aria-expanded',x===it&&o)})};
 const ksv=$('#ksv');if(ksv){const pick=b=>{if(!b||b.getAttribute('aria-selected')==='true')return;$$('#ksv [role=tab]').forEach(x=>x.setAttribute('aria-selected',x===b));$('#ksp').setAttribute('aria-labelledby',b.id);$$('#ksp .ksv-pane').forEach(p=>{const on=p.dataset.pane===b.dataset.i;p.classList.toggle('on',on);on?p.removeAttribute('aria-hidden'):p.setAttribute('aria-hidden','true')})};ksv.addEventListener('mouseover',e=>{if(matchMedia('(hover:hover)').matches)pick(e.target.closest('.ksv-tabs [data-i]'))});ksv.addEventListener('focusin',e=>pick(e.target.closest('.ksv-tabs [data-i]')));ksv.onclick=e=>pick(e.target.closest('.ksv-tabs [data-i]'))}
 $$('[data-lv]').forEach(b=>b.onclick=()=>{['lv','city','fn','mode','type','ind'].forEach(k=>F[k].clear());F.q='';F.lv.add(b.dataset.lv);F.page=1;location.hash='jobs'});
 $$('[data-cities]').forEach(b=>b.onclick=()=>{['lv','city','fn','mode','type','ind'].forEach(k=>F[k].clear());F.q='';b.dataset.cities.split('|').filter(c=>JOBS.some(j=>j.city===c)).forEach(c=>F.city.add(c));F.page=1;location.hash='jobs'});
 $$('.quick button').forEach(b=>b.onclick=()=>{F.q=b.dataset.q;F.city.clear();F.lv.clear();F.page=1;location.hash='jobs'});
 $$('[data-browse]').forEach(a=>a.onclick=e=>{e.preventDefault();['lv','city','fn','mode','type','ind'].forEach(k=>F[k].clear());F.q='';F[a.dataset.browse].add(a.dataset.v);F.page=1;location.hash='jobs'});
}

/* GCC map: Natural Earth 1:50m via world-atlas, Mercator, lon 31–63, lat 9–35, 1000 wide */
const MAPD={"ae":"M791 339l2 3 0 19-1 2-2 3-2 1-2 2-3 2-2-2-1-3 2-1-1-2-2 0-2 0-1 2-1 4 0 4-1 3 0 3 1 2 0 2-1 5 5 1 1 2 1 2-3 2-4 0-2 0-5 1-2 2 1 2 1 2-1 3-1 3-2 4-2 5-3 7-2 5 0 4 0 2 0 5-2 3-3 0-3-1-4 0-5-1-6-1-6-1-6 0-7-1-7-1-7-1-6-1-6-1-5 0-4-1-2 0-3-1-2-2-2-2-1-2-2-2-2-2-1-3-2-2-2-2-2-2-1-3-2-2-2-2-1-2-2-2-2-3-2-2-1-2-1-2-1-6 1-3 0 2 2 1 2 0 2 6 1 3 2 0 7 1 4-1 8-4 5-1 11 0 10 2 15 1 2-1 8-3 5-3 3-1 2-2 1-4 1-2 2-1 1-2 1-4 3-3 11-8 6-7 1-2 4-3 2-4 13-10 3-4 2-5 2 0 1 4-1 3 0 4 0 2 3 2 2-1zM790 353l0-2-2 1 0 2 2-1zM698 387l-2 0-2-1 4-2 2-2 0 3-2 2zM676 386l-2-2 2-1 1 2zM716 390l-3 1-3 0-3-1 2-1 5-2 1 2zM733 381l-3 0 1-2 2 2z",
"sa":"M184 348l-3-2-1-2-7-3-1-2 2 0 6 3 5 5zM343 639l3 0 0-3 3 3 0 4-2-1-1-2-3 1-2-1-3-3-1-2 2-2 1-2 2 1 0 4 0 2zM656 564l-8 1-7 1-8 1-10 2-7 1-11 1-10 2-9 1-10 1-7 1-5 2-6 3-8 4-9 4-4 3-5 6-2 3-5 5-3 4-4 5-2 4-2 7-2 2-4 2-3 1-6 0-3-4-3-4-2-2-6 0-7 1-7-1-9 0-8-1-4-1-5-3-3 0-6 0-6 0-7 0-6 0-6 1-2 1-2 0-2 1-3-1-2 0-3 0-2-2-1-2-2-1-2 0-2 0-2 1-2 1-3 3 1 3-2 2-1 3 0 2 0 4 1 3 1 2-1 3-2 1-1 2-2 3-6 4-1-2-1-4-1-3 0-3-2-2-3-2 0-3-2-3-3-2-2-5-1-6-8-7-9-7-3-4-5-9-2-6-6-7-1-3-1-4-1-4-1-3-6-13-2-2-2-3-1-3-4-3-5-6-12-9-6-1-5-3-4-4-4-8-6-8-6-11 2-4 0-3-2-5-2-4-1-3 1-5 0-6 1-3 1-3-1-7-2-4 0-2-2-1-2-3 2 0-3-4-1-2-2-5-1-3-5-9-3-5-5-7-6-5-4-2-2-2-3 0-3-3-3-1-3 0-3-6-3-5-5-7 1-2 2-3-1-4-1-3-2-4-7-13-2-1-3-2-2-6-1-4-5-3-8-17-5-6-2-4-5-6-3-7-6-6-5-11-7-10-4-2-7-1-4-1-3 3 0-3 2-5 3-8 1-8 4-22 7 1 6 1 8 1 8 2 5 0 8-5 6-5 4-7 3-6 2-1 5-1 9-2 8-1 3-6 2-6 7-5 4-2-5-6-5-6-6-6-4-5-7-8-5-5 8-2 9-3 9-2 10-4 8-2 13-4 6-1 6-5 7 1 10 2 10 2 11 2 3 1 11 7 6 4 8 4 10 6 6 4 9 5 7 6 8 7 10 8 7 7 11 8 10 9 10 8 9 7 10 8 11 1 14 2 14 1 13 1 5-1 6 1 8 1 5 0 10 2 2 5 1 4 1 4 3 3 6 0 6 0 7 0 5 0 2 3 1 3 3 8 4 6 1 2 1 4-1 3 4 3 5 3 2 0 3 2-2 2 3 4 4 5 4 1 6 7 8 4 5 6-2-1-2 0 0 3 1 3 2 2 3 2 0 3-1 8-2-1-2 0 1 5 2 4 2 3 1 5 1 2 6 5 2 4 1 8 4 4 1 3 3 3 1 4 3 3 3 1 2 0 3-1 2-1 3 2 2-1 0 2-1 2-2 4 2 1 3 0 2 1 1 6 2 3 1 2 2 2 2 3 2 2 1 2 2 2 2 2 1 3 2 2 2 2 2 2 1 3 2 2 2 2 1 2 2 2 2 2 2 1 3 0 4 1 5 0 6 1 6 1 7 1 7 1 7 1 6 0 6 1 6 1 5 1 4 0 2 0 3 1 3-3 2 4 2 3 3 4 2 5 3 4 2 4-1 3-1 4-1 4-1 3-2 4-1 4-1 4-1 3-1 4-1 4-1 3-2 4-1 4-1 3-1 4-1 4-1 3-2 5-3 1-5 2-6 2-5 2-6 2-5 2-5 2-6 1-5 2-5 2-6 2-5 2-6 2-5 2-5 2-6 2-5 2-4 1zM175 337l-2-1 0-2 1-2 0 2 1 2z",
"qa":"M633 375l-2 1-3 1-2 0-2-1-4-3-1-4 1-2 0-2-2-10-1-7 1-2 1-2 2-4 1-3 3-9 3-4 5-2 4 5 5 3 1 5-2 3-1 5 1 3 0 2 2 4 1 4 0 4-1 3-1 2-4 8-5 2z",
"om":"M866 524l-2 0 0-4 4-6 3-6 3 6-4 3-2 5-2 2zM690 641l-2-4-2-4-1-5-2-4-2-3-2-1-1-3-2-4-1-3-2-3-1-3-1-4-2-3-1-3-1-4-2-3-1-3-2-3-1-4-1-3-2-3-1-4-1-3 4-1 5-2 6-2 5-2 5-2 6-2 5-2 6-2 5-2 5-2 6-1 5-2 5-2 6-2 5-2 6-2 5-2 3-1 2-5 1-3 1-4 1-4 1-3 1-4 2-4 1-3 1-4 1-4 1-3 1-4 1-4 2-4 1-3 1-4 1-4 1-3-2-4-3-4-2-5-3-4-2-3-2-4 0-5 0-2 0-4 2-5 3-7 2-5 2-4 1-3 1-3-1-2-1-2 2-2 5-1 2 0 4 0 3-1-1-3-1-2-4-1 0-4 0-3-1-2 0-3 1-2 0-5 0-3 2-3 2 0 2 0 1 2-2 1 1 3 2 2 2-1 3-3 2-1 1-2 2-2 4 9 4 9 4 5 5 6 6 6 3 2 13 4 6 1 10 2 6 3 2 0 3-1 3 0 6 4 2 5 2 2 3 3 1 4 5 5 4 6 3 5 4 2 5 1 4 2 0 3 0 4-1 2-4 6-1 4-4 5-4 10-2 2-8 5-5 6-7 10-5 10-1 3-4 1-3 0-2-1 1-3 0-3-2 0-2 1-5 7-3 4 0 4-1 5-2 5-1 4 0 3 1 6 0 6 1 3 1 4-2 2-2 0-8 1-8 1-7 3-4 2-5 6-4 13-5 6-3 2-9 0-12 2-4 1-7 8-1 3 2 2 0 2 0 2-4 6-3 3-9 3-3-2-4 0-5 0-10 1-4 2-5 2-5 4-10 1-7 2zM791 339l-2 1-2-1-1-3 0-4 1-3-1-4-2 0 2-5 2-1 3 0 1-3 2-1 0 5 0 3-1 11-2 2 0 3zM790 353l-2 1 0-2 2-1 0 2z",
"kw":"M540 199l-2 1-2-3-2-4 1-2 0-2 1-2 2 1 4 5 0 2-2 4zM545 238l-5 0-7 0-6 0-6 0-3-3-1-4-1-4-2-5-10-2-5 0-8-1-6-1 5-6 3-3 4-7 2-5 2-5 2-4 2-3 2-1 3-2 6 0 4 0 4 1 7 3 0 5 3 5 2 3 0 2-2 0-4-2-4 5-3 2 3 2 3 0 2-1 2 2 1 2 0 3 3 8 2 3 3 5 1 2 0 2 2 4z",
"bh":"M613 331l-1 3-1-1-3-5 1-3-1-5 0-1 3-1 1 1-1 1 2 3 0 4 0 4z",
"o":"M690 641l-16 6-4 3-3 3-3 4-2 7 1 6-4 6-4 1-4 3-5 2-11 5-10 3-15 3-6 4-5 3-8 0-11 4-7 2-7 5-3 5-7 7-4 2-7 2-5 0-9-2-4 3-7 4-7 6-5 2-9 2-6 2-4 1-5 1-9 0-9 0-8 2-4 4-4 5-7 2-4 6-5 1-4 1-4-2-9 5-7 1-4 1-5-2-6-3-5 2 0-5-8-13 2-12-2-7-4-5 0-7-2-4-1-5-2-9 0-4-2-8-7-3 4-1-2-12 4-13-1-11 6-4 3-5 3-4-2-5 0-4 1-5 1-4 3-4 4-2 4 0 3 3 5 2 4 1 5-1 8-2 6 0 7 0 6 0 6 0 8 3 4 1 8 1 9 0 7 1 7-1 5 0 6 6 3 4 6 0 7-3 4-9 2-4 4-5 3-4 5-5 7-9 4-3 9-4 8-4 6-3 5-2 7-1 10-1 9-1 10-2 11-1 7-1 10-2 8-1 7-1 8-1 2 7 3 6 1 4 3 6 3 7 3 6 1 4 3 6 3 7 3 4 4 7 1 5 2 4 2 4zM711 771l5-1 9 0 10 3-3 3-5 1-4 3-13 1-4-1-9-6 3-3 4-3 7 3zM156 14l5 0 4 0 5 1-4 3 4 2 5 10-5 6-4 3 2 4-5 1-4 0-3 3-1 5-1 5-3 3-3 3-4 3-4 5-5 1-7 0 3-6 2-5 3-4 5-15 3-5 1-8 5-8 4-2 2-5zM150 85l5 3 3 5 5 1 5 4 14 3 8-6 7-4 9-6 5-3 9-6 7-4 8-5 8-5 2 8 2 8 3 8 2 8-1 7 7-2 1 4-4 5-5 4-7 2-13 4-8 2-10 4-9 2-9 3-8 2 5 5 7 8 4 5 6 6 5 6 5 6-4 2-6 4-3 7-2 5-9 2-9 2-5 1-5 7-4 7-6 5-7 5-6 0-8-2-8-1-6-1-7-1 1-5 2-11 1-4 2-9 1-9 0-5 2-5 2-5 3-6 2-6-1-7 1-5 2-7 1-4 0-8 0-4 1-5-1-6 1-8 5-5zM152 59l-1 4 2 5-1 4 2 5-4 7-6 3-2 11-4-2-4-2-7 1-2 5-1 7 0 6 0 4 5 2-3 5-3 3-2 8 7 1 6-2 4-3 0 6 0 4-1 9-2 4-3 7-2 5-1 4 0 8-2 8-1 7-2 8-5-9-2-6-3-8-4-9-1-5-3-9-2-6-3-8 4-3 5-8 5-14 4-11 4-15 2-8 2-5 1-5 4 0 6 1 4-7 6-3 3-3zM142 98l1 6-1 5 0 4 0 8-1 4-1 4-6 5-6 2-6 0 1-7 3-5 4-2-3-4-3-5 0-4 1-7 2-7 4-2 5 1 4 4zM355-38l9 0 4 0 5 0 5 0 5 0 8 0 5 0 5 0 6 0 4 0 4 0 4 0 5 0 5 0 5 0 4 0 4 0 6 0 5 0 5 2 2 4 7 0 7 1 0 4-4 1-2 6 1 4 3 4 2 4-4 5-4 2-7 9-1 7-5 1-1 4 2 7 0 5-3 4-1 4 9 10 4 2 2 5 4 3 4 7-2 5 1 4 6 1 9 5 6 5 6 4 5 4 5 0 4 5 3 7 6 8 4 5-2 7-3 7 0 10 0 5 5 0 6 0 0 7 0 6 0 7 4 1 2 4 4 1 2 4 1 5 3 3-6 0-6-3-5 1-7-2-4-1-4 0-6 0-5 3-4 7-2 5-2 5-4 7-3 3-5 6-5 1-13-1-14-1-14-2-10-1-11-8-9-7-10-8-10-9-11-8-7-7-10-8-8-7-7-6-9-5-6-4-10-6-8-4-6-4-11-7-14-3-10-2-10-2-7-1 4-5-1-4-4 1-5-5 1-9-3-8-2-8-2-8 9-6 6-4 10-5 9-6 8-5 9-6 9-5 7-2 6-8 3-6 0-10 0-10 1-5 2-5 2-4-1-6-1-5 4-2 7 0 4 0 6 0 8 0 4 0zM787 295l-3 4-4 4-7 0-6 2-4 2-4-2 8-3 7-3-1-5 5 1 6-2 4-1zM716-38l9 0 8 0 4 0 4 0 4 0 7 0 5 0 5 0 6 0 8 0 7 0 4 0 4 0 4 0 7 0 8 0 5 0 6 0 5 0 9 0 5 0 7 0 5 0 4 0 5 0 5 0 7 0 10 0 6 0 4 0 12 0 7 0 4 0 12 0 13 0 4 5 1 4-1 4 1 4-1 5-2 4-2 4 1 4-1 4-1 5-3 5-2 4-4 3 0 5 3 4-8 0-2 4-3 4 2 10-2 5 3 4 7 1 4 1-5 7-6 8 0 6 2 7 2 7 4 13-1 10 0 4 0 5 1 9 9 2 7 1 10 1 3 4 2 7 0 6-8 12-7 8-7 9-8 9 6 7 3 5 5 6 1 4 5 9 2 5 6 7 4 4 5 2 10 3 6 7 5-1 1 9 1 7 1 11-1 5 1 4 11-1 4 4-2 5 1 4-3 8-12 1-4 1-6 1-5 3-1 4-4 0-8 5-3 8-1 5-3 3 0 6-1 11-3 3-4 3-5-1-4-2-14-3-2-5-6 4-12-3-4 1-9-1-5-3-7 2-6 0-7-5-9-1-6 1-4-1-6-2-7 0-14-5-2-4-2-4 0-5-3-7-1-11-1-4-2-4-5-6-15-4-7 2-6 4-9 2-4 5-7 2-4 2-8 6-5 1-7-3-9-3-5-2-8 1-10-5-5-5-11-5-9-6-3-6-4-5-9-3-5-4-6-1-5 0-5-2-7-8-5-11-2-10-6-5 0-5-2-4-4-1 0-7-4-7-5-5-5-7-3-6-2-6-16 6-4-3-12-7 4-2 2-4-7-1-3 4 0 6 0 4-3 3-5 0-4 3-3-3-2-4-1-5-4-1-2-4-4-1 0-7 0-6 0-7-6 0-5 0 0-5 0-10 3-7 2-7-4-5-4-6-5-9-3-4-6-1-5-4-6-4-6-5-6-4-9-1-1-5 2-5-4-7-4-3 0-4-4 0-9-12-1-5 3-4 0-5-3-5 2-4 4-2 1-6 8-11 4-2 4-5-2-4-3-4-1-4 2-6 4-1 3-3-10-2-5 1-4-5-5-2-4 0-4 0-4 0-4 0-6 0-6 0-6 0-6 0 4 0-4 0-4 0 5 0 4 0 4 0 7 0 8 0 4 0 4 0 5 0 5 0 11 0 6 0 7 0 5 0 9 0 7 0 6 0 5 0 4 0 9 0 4 0 8 0 4 0-5 0 5 0-4 0-4 0 6 0 5 0 7 0 7 0 4 0 4 0 9 0 11 0 8 0 5 0 6 0 6 0 13 0 6 0 20 0 13 0 37 0 13 0 4 0-7 0 7 0zM173 719l-1-10-1-6-1-6 0-7 3-3 1-4 3-12 5-9 3-9 0-6-1-5 3-6 0-7 6-1 5 0 4-2 1-6 5-2 4-3 4-1 4-2 4-1 4-2 3-4 4-6 12 17 4 11 3 12 3 17 2 9 4 4 3 8 4 3 3 8 2-4 2-5 4 3 2 6 5 6 7 2 6 2 5 5 12 4 10 12 5 9 18 12 4 6 1 6 4 0 7 7 2 4 5 2 4 0-3 5-4 1-3 7-9-3-6-2-5-7-6-3-3-5-3-5-4-4-8-6-8-8-5-7-4-5-9-3-6-4-4-3-5-1-5 1-4-2-5-1-5 0-6 2-4-4-4 0-6 3-9 2-4-1-5-6-5-2-4-3-4 3-3 8-2 5-3 5-6-7-3-3-4 2-2 4-4 0-4-1-5 0-4 2zM183 464l-10 0-10 0-10 0-11 0-10 0-10 0-10 0-11 0-10 0-10 0-10 0-11 0-10 0-10 0-10 0-11 0-5 0 1-5-4-2-3 7-5 0-12 0-12 0-10 0 0-8 0-7 0-8 0-7 0-8 0-8 0-7 0-8 0-8 0-7 0-8 0-8 0-7 0-8 0-8 0-8 0-8 0-7 0-8 0-8 0-8 0-8 0-8 0-7 0-8 0-8 0-8 0-8 0-8 0-8 0-8 0-8 0-7 0-7 0-9 0-11 0-5 0-7 0-4 0-4 0-4 0-5 0-5 0-5 0-5 0-4 0-5 0 4 0 9 0 5 0 5 0 4 0-6 0-8 4-1 4-2 2-4 8-2 11-4-12 6 5 0 4-1 5-1 2-5 4 1 10 4 10-2 4 1 5 6-7-6-4 7 4 2 4 1 2 5 4-1 1-5 9 5 5 1 5-1 9-2 7 1 9 0 8-2 8-4 5 11 2 6 3 9 1 5 4 9 3 8 2 6 2 9-1 5-3 6-4 18-5 14-1 9-3 8-3 4-6-2-9-8-5-7-5-5-6-6-1-5-2-10-9-11-1-4-3-4-3-10-2-7-2 5-3 3-2 5 7 8 2 8 0 7 5 7 2 5 5 7 6 8 5 6 4 3 2 9 0 4 3 6 5 6 2 7 2 14 3 4 9 18 7 12 4 8 5 11 11 23 6 7 3 4 5 3 4 4-4 0-4 3 0 14 2 6 4 11 3 3 4 4 9 4 6 8 13 10zM383 807l-3 4-4 6-3 6-5 0-4-2-6 1-5 1-4 0-4 1-5 0-3-7-1-7 0-6 2-4 4-4 6-9 5-6 3-5 9 3 5-6 5-3 4-2 5 8 4 9-3 5-9 7-7 2-5 6-4 0 4 2 4-2 4-1 4 0 4 1z"};

/* ---------- GCC MAP (real geography, SVG, 3D tilt) ---------- */
const MERC=la=>Math.log(Math.tan(Math.PI/4+la*Math.PI/360));
const MP=(lo,la)=>[(lo-31)*31.25,(MERC(35)-MERC(la))*180/Math.PI*31.25];
const MCITIES=[['Dubai',55.27,25.2,'r','u'],['Abu Dhabi',54.38,24.45,'r','d'],['Riyadh',46.68,24.71,'l','m'],['Jeddah',39.19,21.49,'l','m'],['Doha',51.53,25.29,'l','d'],['Manama',50.59,26.23,'l','u'],['Muscat',58.41,23.59,'r','m'],['Kuwait',47.99,29.38,'r','u']].map(([n,lo,la,h,v])=>{const [x,y]=MP(lo,la);return {n,x,y,h,v,c:JOBS.filter(j=>j.city===n).length}});
const MCTRY={ae:['United Arab Emirates','UAE'],sa:['Saudi Arabia','KSA'],qa:['Qatar','Qatar'],om:['Oman','Oman'],kw:['Kuwait','Kuwait'],bh:['Bahrain','Bahrain']};
const ROUTES=[[0,2],[3,0],[4,6],[7,1],[2,5],[6,3],[1,4],[5,0],[2,7],[0,6],[3,4],[7,0]];
function mapSVG(){
 const gccAll=Object.keys(MCTRY).map(k=>MAPD[k]).join('');
 const arc=(a,b,i)=>{const A=MCITIES[a],B=MCITIES[b];const mx=(A.x+B.x)/2,my=(A.y+B.y)/2,d=Math.hypot(A.x-B.x,A.y-B.y);return `<path id="rt${i}" class="rt" d="M${A.x.toFixed(1)} ${A.y.toFixed(1)}Q${mx.toFixed(1)} ${(my-d*0.38).toFixed(1)} ${B.x.toFixed(1)} ${B.y.toFixed(1)}" style="--i:${i}"/>`};
 return `<svg class="gmap" viewBox="110 120 860 700" role="img" aria-label="Map of the GCC with live roles by city">
 <defs>
  <pattern id="pd" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.35" fill="#07532A"/></pattern>
  <pattern id="ps" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r=".9" fill="#B9CCC0"/></pattern>
  <linearGradient id="lg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#EBECF5"/><stop offset="1" stop-color="#D3E6DA"/></linearGradient>
  <filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#1F2457" flood-opacity=".28"/></filter>
 </defs>
 <rect x="110" y="120" width="860" height="700" fill="url(#ps)" opacity=".7"/>
 <path class="nb" d="${MAPD.o}"/>
 <g filter="url(#sh)">${[10,8,6,4,2].map(o=>`<path d="${gccAll}" transform="translate(0 ${o})" fill="${o>6?'#062B15':'#2A3070'}"/>`).join('')}</g>
 <g class="cty">${Object.keys(MCTRY).map(k=>`<path class="c c-${k}" data-k="${k}" d="${MAPD[k]}"/><path class="cd" d="${MAPD[k]}"/>`).join('')}</g>
 <g class="rts">${ROUTES.map((r,i)=>arc(r[0],r[1],i)).join('')}</g>
 <g class="runners">${ROUTES.map((r,i)=>`<circle r="3.6" class="run" opacity="0"><animateMotion dur="3.2s" begin="${(i*0.55).toFixed(2)}s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;.62;1" calcMode="linear"><mpath href="#rt${i}"/></animateMotion><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.05;.58;.62;1" dur="3.2s" begin="${(i*0.55).toFixed(2)}s" repeatCount="indefinite"/></circle>`).join('')}</g>
 <g class="cities">${MCITIES.map((c,i)=>`<g transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})"><circle class="pls" r="6"><animate attributeName="r" values="5;20" dur="2.4s" begin="${(i*0.3).toFixed(1)}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".7;0" dur="2.4s" begin="${(i*0.3).toFixed(1)}s" repeatCount="indefinite"/></circle><circle r="6.5" fill="#fff"/><circle r="4.2" class="cdot" data-ci="${i}"/></g>`).join('')}</g>
</svg>`;
}
let mTok=0;
function initMap(){
 const host=$('#mapx');if(!host)return;const tok=++mTok;
 host.innerHTML=`<div class="m3d" id="m3d">${mapSVG()}</div><div class="mlab" id="mlab">${MCITIES.map((c,i)=>`<button class="gl ${c.h} ${c.v}" data-i="${i}" aria-label="${c.n}: ${c.c} roles"><span class="gi"><b>${c.n}</b>${c.c?`<em>${c.c}</em>`:''}</span></button>`).join('')}</div><div class="mtip" id="mtip" hidden></div>`;
 const m3=$('#m3d'),labs=$$('.gl',host),dots=$$('.cdot',host),tip=$('#mtip');
 labs.forEach(b=>b.onclick=()=>{F.city=new Set([MCITIES[+b.dataset.i].n]);F.q='';F.lv.clear();F.page=1;location.hash='jobs'});
 $$('.c',host).forEach(p=>{const [nm,code]=MCTRY[p.dataset.k];const n=JOBS.filter(j=>j.ctry===code).length;
  p.onmouseenter=()=>{tip.hidden=false;tip.innerHTML=`<b>${nm}</b><span>${n?n+' live role'+(n>1?'s':''):'Set an alert'} · tap to view</span>`};
  p.onmousemove=e=>{const r=host.getBoundingClientRect();tip.style.transform=`translate(${e.clientX-r.left+14}px,${e.clientY-r.top+14}px)`};
  p.onmouseleave=()=>tip.hidden=true;
  p.onclick=()=>{F.city=new Set(JOBS.filter(j=>j.ctry===code).map(j=>j.city));F.q='';F.lv.clear();F.page=1;location.hash='jobs'}});
 let tx=0,ty=0,cxv=0,cyv=0;
 host.onpointermove=e=>{if(e.pointerType!=='mouse')return;const r=host.getBoundingClientRect();tx=(e.clientX-r.left)/r.width-.5;ty=(e.clientY-r.top)/r.height-.5};
 host.onpointerleave=()=>{tx=0;ty=0};
 const t0=performance.now();
 const frame=now=>{if(!document.contains(host)||tok!==mTok)return;
  const el=(now-t0)/1000;cxv+=(tx-cxv)*.06;cyv+=(ty-cyv)*.06;
  const sw=reduce?0:Math.sin(el*.35)*1.2;
  m3.style.transform=`rotateX(${22-cyv*10}deg) rotateZ(${-5+cxv*6+sw}deg) rotateY(${cxv*8}deg)`;
  const hr=host.getBoundingClientRect();
  dots.forEach((d,i)=>{const r=d.getBoundingClientRect();labs[i].style.transform=`translate(${r.left+r.width/2-hr.left}px,${r.top+r.height/2-hr.top}px)`});
  if(!reduce||el<.1)requestAnimationFrame(frame)};
 requestAnimationFrame(frame);
}

/* ---------- SCROLL STORY ---------- */
let storyBound=false;
function story(){
 const sec=$('#story');if(!sec)return;const items=$$('.st-list li'),paper=$('#paper'),mp=$('#mpop'),bar=$('#stp'),badge=$('#ppb'),sc=$$('.pp-scores b');
 const upd=()=>{if(!document.contains(sec))return;
  const r=sec.getBoundingClientRect(),tot=r.height-innerHeight;let p=tot>0?Math.min(1,Math.max(0,-r.top/tot)):0;
  if(innerWidth<900||reduce)p=Math.min(1,Math.max(0,(innerHeight*0.6-r.top)/(r.height*0.9)));
  const s=p<0.33?0:p<0.66?1:2;
  items.forEach((li,i)=>li.classList.toggle('on',i===s));items.forEach((li,i)=>li.classList.toggle('past',i<s));
  bar.style.transform=`scaleY(${p})`;
  const ry=-18+p*30,rx=8-p*6;paper.style.transform=`rotateY(${ry}deg) rotateX(${rx}deg) translateZ(0)`;
  paper.dataset.s=s;badge.textContent=['Uploaded','Positioned','Matched'][s];
  const k=Math.min(1,Math.max(0,(p-0.33)/0.25));sc.forEach(b=>b.textContent=Math.round(+b.dataset.to*k));
  mp.classList.toggle('on',s===2);
 };
 if(!storyBound){addEventListener('scroll',()=>requestAnimationFrame(()=>$('#story')&&story.u&&story.u()),{passive:true});storyBound=true}
 story.u=upd;upd();
}

function drawCanvas(){}
/* ---------- GLOBAL INTERACTIONS ---------- */
/* tilt, spotlight, magnetic */
const fine=false;
if(false){
 document.addEventListener('pointermove',e=>{
  const t=e.target.closest('[data-tilt]');
  $$('[data-tilt].tilting').forEach(x=>{if(x!==t){x.classList.remove('tilting');x.style.transform=''}});
  if(t){const r=t.getBoundingClientRect(),px=(e.clientX-r.left)/r.width,py=(e.clientY-r.top)/r.height;const k=t.classList.contains('lead')?3:t.classList.contains('cv-card')?6:7;
   t.classList.add('tilting');t.style.transform=`perspective(900px) rotateX(${(.5-py)*k}deg) rotateY(${(px-.5)*k}deg) translateY(-3px)`;t.style.setProperty('--mx',px*100+'%');t.style.setProperty('--my',py*100+'%')}
  const m=e.target.closest('[data-mag]');
  $$('[data-mag].magging').forEach(x=>{if(x!==m){x.classList.remove('magging');x.style.transform=''}});
  if(m){const r=m.getBoundingClientRect();m.classList.add('magging');m.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.18}px,${(e.clientY-r.top-r.height/2)*.25}px)`}
 },{passive:true});
}

document.addEventListener('click',e=>{
 const sv=e.target.closest('[data-save]');if(sv){e.stopPropagation();const i=+sv.dataset.save;saved.has(i)?saved.delete(i):saved.add(i);$$(`[data-save="${i}"]`).forEach(b=>{b.setAttribute('aria-pressed',saved.has(i));if(b.classList.contains('btn'))b.textContent=saved.has(i)?'Saved':'Save role'});toast(saved.has(i)?'Role saved':'Removed from saved roles');return}
 const ap=e.target.closest('[data-apply]');if(ap){e.stopPropagation();openApply(+ap.dataset.apply);return}
 const go=e.target.closest('[data-go]');if(go&&!e.target.closest('a,button')){location.hash=go.dataset.go;return}
 if(e.target.closest('[data-close]')||e.target.id==='scrim'){closeAll()}
 const cp=e.target.closest('[data-copy]');if(cp){const t=$(cp.dataset.copy).textContent;const fb=()=>{const r=document.createRange();r.selectNodeContents($(cp.dataset.copy));const s=getSelection();s.removeAllRanges();s.addRange(r);toast('Selected. Press Ctrl+C to copy')};navigator.clipboard?navigator.clipboard.writeText(t).then(()=>toast('Copied'),fb):fb()}
 const tt=e.target.closest('[data-toast]');if(tt)toast(tt.dataset.toast);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll();if(e.key==='Enter'&&e.target.matches('[data-go]'))location.hash=e.target.dataset.go});
addEventListener('scroll',()=>$('#nav').classList.toggle('s',scrollY>6),{passive:true});
$('#burger').onclick=()=>$('#mnav').classList.add('open');$('#mclose').onclick=()=>$('#mnav').classList.remove('open');
$('#mega').innerHTML=SV.map(s=>`<a href="#${s.id}"><b>${s.n}<span class="num">$${s.price.toLocaleString()}</span></b><small>${s.sub}</small></a>`).join('')+`<a href="#solutions" class="all">Compare all five services <span>→</span></a>`;
$('.dd button').onclick=()=>location.hash='solutions';
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),2400)}

function counters(){$$('[data-count]').forEach(el=>{if(reduce)return;const to=+el.dataset.count,d=+el.dataset.dec||0,s=el.dataset.suf||'',t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/1500),v=to*(1-Math.pow(1-k,4));el.textContent=(d?v.toFixed(d):el.dataset.comma?Math.round(v).toLocaleString('en-US'):Math.round(v))+s;if(k<1)requestAnimationFrame(f)})(t0)})}
let io;function reveal(){if(reduce||!('IntersectionObserver' in window))return;io?.disconnect();io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.remove('pre');io.unobserve(en.target)}}),{rootMargin:'0px 0px -8% 0px'});
 $$('.rv').forEach((el,i)=>{if(el.getBoundingClientRect().top>innerHeight){el.classList.add('pre');el.style.transitionDelay=(i%4)*60+'ms';io.observe(el)}})}

/* ---------- DESIGN NOTES LAYER ---------- */
let dnOn=false;
function drawPins(){if(!dnOn)return;const box=$('#pins');box.innerHTML='';let n=0;
 $$('[data-n]').forEach(el=>{const r=el.getBoundingClientRect();if(!r.width||!NOTES[el.dataset.n])return;if(el.closest('.drawer')&&!$('#drawer').classList.contains('on'))return;n++;
  const p=document.createElement('button');p.className='pin';p.textContent=n;p.setAttribute('aria-label','Design note '+n+': '+NOTES[el.dataset.n][0]);
  const fixed=el.closest('.nav,.drawer');p.style.position=fixed?'fixed':'absolute';p.style.zIndex=fixed?'100':'';
  const top=(fixed?r.top:r.top+scrollY)-10,left=Math.min((fixed?r.left:r.left+scrollX)-10,innerWidth-36);
  p.style.top=top+'px';p.style.left=Math.max(6,left)+'px';
  p.onclick=ev=>{ev.stopPropagation();$$('.note').forEach(x=>x.remove());$$('.pin').forEach(x=>x.classList.remove('on'));p.classList.add('on');const nt=NOTES[el.dataset.n],d=document.createElement('div');d.className='note';d.innerHTML=`<b>${nt[0]}</b><p>${nt[1]}</p>${nt[2]?`<div class="src">Source: ${nt[2]}</div>`:''}`;d.style.position=p.style.position;d.style.top=(top+32)+'px';d.style.left=Math.max(12,Math.min(parseFloat(p.style.left),innerWidth-340))+'px';box.appendChild(d)};
  box.appendChild(p)})}
document.addEventListener('click',e=>{if(!e.target.closest('.pin,.note'))$$('.note').forEach(x=>x.remove())});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{drawPins();if($('#cv'))drawCanvas()},150)});

if(LANG==='ar')trEl(document.body);
route();
})();
