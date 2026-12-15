# Kanbot — قائمة تحسينات الواجهة الأمامية (Frontend)

> نطاق المراجعة: `kanbot/client` فقط (الباك إند لا يُعدَّل).
> حالة المشروع الآن: `eslint` نظيف، `tsc -b` بدون أخطاء، والبناء ينجح، لكن الحزمة **ملف JS واحد بحجم 1.13 MB (345 KB gzip)**.
>
> الأولوية: 🔴 عالية (خلل أو متطلب ناقص) · 🟠 متوسطة · 🟢 تحسين / إضافة
> الجهد: S (ساعات) · M (يوم) · L (أكثر من يوم)

---

## أولاً: أخطاء ومتطلبات ناقصة (يجب إصلاحها أولاً)

| # | المشكلة | المكان | الأولوية / الجهد |
|---|---|---|---|
| 1 | **السحب على لوحة السبرنت ليس متفائلاً (optimistic).** الدالة `useMoveTodo` تعدّل كاش قوائم `todos` فقط، بينما اللوحة تقرأ من `sprintKeys.board`، فترجع البطاقة لمكانها حتى يكتمل `refetch`. المتطلب SPR-5 ينص على تحديث فوري مع rollback. | `hooks/todos/useMoveTodo.ts`، `features/board/BoardPage.tsx:347` | 🔴 M |
| 2 | **لا يمكن إعادة الترتيب داخل العمود نفسه على اللوحة.** البطاقات تستخدم `useDraggable` وليس `useSortable`، و`handleDragEnd` يتجاهل الإفلات في العمود نفسه. المتطلب SPR-5 يطلب ذلك. | `BoardPage.tsx:135,354` | 🔴 M |
| 3 | **لا بديل للسحب على اللوحة.** لا توجد قائمة على البطاقة لتغيير الحالة (المتطلب SPR-5 يطلب بديلاً غير السحب)، والبطاقة نفسها `Card` مع `onClick` بدون `role="button"` أو دعم لـ Enter. | `BoardPage.tsx:148` | 🔴 S |
| 4 | **تسجيل الخروج لا يمسح كاش React Query.** المتطلب AUTH-4 يطلب مسح البيانات المخزنة، وإلا يرى المستخدم التالي بيانات السابق للحظة. الحل: `queryClient.clear()` داخل `logout` و`handleSessionExpired`. | `features/auth/AuthProvider.tsx:86` | 🔴 S |
| 5 | **ومضة شاشة تحميل كاملة عند كل بحث أو فلتر.** كل تركيبة فلاتر جديدة تعني query key جديداً، فتصبح `isLoading` صحيحة وتُستبدل الصفحة كلها بـ Spinner. الحل: `placeholderData: keepPreviousData` في `useTodos` ومؤشر تحميل صغير داخل حقل البحث. | `features/backlog/BacklogPage.tsx:761`، `hooks/todos/useTodos.ts` | 🔴 S |
| 6 | **حذف المهمة ليس فورياً.** المتطلب BL-4 يقول إن المهمة تختفي "right away"، لكن `useDeleteTodo` ينتظر الخادم ثم يعيد الجلب. الأفضل جعله optimistic، مع زر "تراجع" (Undo) في الـ toast. | `hooks/todos/useDeleteTodo.ts` | 🟠 S |
| 7 | **تحديث المهمة لا يُبطل كاش اللوحة.** `useUpdateTodo` لا يبطل `sprintKeys.board`، لذلك تستدعي `BoardPage` الدالة `boardQuery.refetch()` يدوياً. يجب نقل ذلك إلى الـ hook نفسه. | `hooks/todos/useUpdateTodo.ts`، `BoardPage.tsx:292,375` | 🟠 S |
| 8 | **حذف مهمة غير متاح من نافذة التفاصيل في اللوحة** (لا يُمرَّر `onDelete`). | `BoardPage.tsx:527` | 🟠 S |
| 9 | **تمييز العمود عند السحب لا يعمل.** اللون `bgcolor: 'primary.50'` غير موجود في الـ palette، فلا يظهر أي لون. استخدم `custom.primarySoft` الموجود في الثيم. | `BoardPage.tsx:115` | 🟠 S |
| 10 | **شريط التقدم في اللوحة يعرض النقاط فقط.** المتطلب SPR-4 يطلب `doneTodos / totalTodos` أيضاً. | `BoardPage.tsx:461` | 🟠 S |
| 11 | **ثغرة open redirect محتملة.** قيمة `?redirect=` تمرَّر إلى `navigate` بدون تحقق. يجب قبولها فقط إذا بدأت بـ `/` ولم تبدأ بـ `//`. | `features/auth/LoginPage.tsx:77` | 🟠 S |
| 12 | **تكرار رسالة انتهاء الجلسة.** عند وصول عدة ردود 401 معاً، يُستدعى `onUnauthorizedCallback` لكل طلب فتظهر عدة toasts وعدة عمليات navigate. يلزم علم (flag) يمنع التكرار. | `api/client.ts:66` | 🟠 S |
| 13 | **`id="todo-menu"` يتكرر في كل صف**، أي معرّفات DOM مكررة وكسر في `aria-controls`. استخدم `useId()`. | `features/backlog/components/BacklogItem.tsx:258` | 🟠 S |
| 14 | **تحليل الأخطاء هش.** يُستدعى `response.json()` على أي رد خطأ، فإذا رجع الخادم أو الـ proxy رداً بغير JSON (مثل 502 HTML) تضيع رسالة الخطأ الحقيقية وتظهر "unexpected error". | `api/client.ts:64` | 🟠 S |

---

## ثانياً: جودة الكود والبنية

### 2.1 تنظيف الكود الميت
- ملفات غير مستخدمة يجب حذفها: `components/layout/AppShell.tsx` و`Sidebar.tsx` و`ProjectSwitcher.tsx`، و`layouts/RootLayout.tsx` (نسخة من `App.tsx`)، و`hooks/projects/useProjectSelection.ts` و`ProjectSelectionContext.tsx` (منطق مكرر وغير مستخدم)، و`hooks/projects/Utils/projectHelpers.ts`، و`App.css` (بقايا قالب Vite).
- حزم غير مستخدمة في `package.json`: `axios` و`zustand`، و`react-router` v8 المثبتة **إلى جانب** `react-router-dom` v7 (اختر واحدة فقط).
- التعليق `// Placeholder routes for Day 2+` وتنسيق المسافات المكسور في `router.tsx:58-62`.

### 2.2 إعادة تنظيم المجلدات
- مكونات UI موجودة داخل `hooks/`: الملفات `ProjectCard.tsx` و`ProjectFormDialog.tsx` في `hooks/projects/` مكانها `features/projects/components/`.
- المقترح لكل feature:
  ```
  features/<name>/
    api.ts          ← طلبات الـ API
    queries.ts      ← hooks الخاصة بـ React Query + query keys
    components/
    <Name>Page.tsx
  ```
- الدالة `requireResponse` مكررة في `api/todos.ts` و`api/ai.ts` (وربما غيرهما). الأفضل أن تعيد `request<T>` قيمة `Promise<T>` مباشرة، مع دالة منفصلة `requestVoid` لردود 204.

### 2.3 تفكيك الملفات الضخمة
| الملف | الأسطر | الاقتراح |
|---|---|---|
| `features/ai/AssistantDrawer.tsx` | 1301 | فيه 25 `useState` ونافذتان كاملتان. يُقسَّم إلى `ChatPanel` و`GenerateTodosDialog` و`PlanSprintDialog`، ويُستخدم `useMutation` بدل حالات `pending/error` اليدوية. |
| `features/backlog/BacklogPage.tsx` | 795 | نقل منطق السحب والإفلات إلى hook باسم `useBacklogDnd`، ومنطق النوافذ إلى `useBacklogDialogs`، ومعالجة الأخطاء إلى hook موحد. |
| `features/board/BoardPage.tsx` | 609 | فصل `BoardColumn` و`BoardTodoCard` و`SprintHeader` و`SprintSummaryDialog` في ملفات مستقلة. |
| `layouts/AppLayout.tsx` | 573 | إعادة استخدام `Sidebar` (بعد تحديثه) بدل كتابته داخل الـ layout. |

### 2.4 توحيد الأنماط المكررة
- **نافذة ملخص السبرنت** مكتوبة مرتين (`BoardPage` و`SprintsPage`)، ومنطقها مكرر أيضاً في `AssistantDrawer.runSummary`. المطلوب مكوّن واحد `SprintSummaryPanel` وhook واحد.
- **`formatSprintDates`** مكررة في `BoardPage` و`SprintsPage`، وكذلك خريطة تسميات الحالات (`columns` و`todoStatusLabelMap`). يُنقل ذلك إلى `lib/format.ts` و`lib/labels.ts`.
- **نافذة حذف السبرنت** مكتوبة يدوياً في `BacklogPage.tsx:1331` مع أن `ConfirmDialog` موجود.
- **إعدادات `useSensors`** لمكتبة dnd-kit مكررة حرفياً في صفحتين. تُنقل إلى hook باسم `useDndSensors()`.
- **معالجة أخطاء الحقول** (`ApiError` ثم `getFieldErrors` ثم `setDetailsError`) مكررة. تُنقل إلى `useTodoDetails()` أو إلى `toFormErrors(error)`.
- **مفاتيح الاستعلام**: بعض الأماكن تستخدم `['projects']` نصاً، وأماكن أخرى تستخدم `projectKeys`. يجب توحيد الاستخدام.
- **أنماط الأزرار المتجاوبة** (`'@media (max-width: 1320px)'`) مكررة 4 مرات في `BacklogPage.tsx:1059-1127`. الأفضل إنشاء مكوّن `Toolbar` أو استخدام breakpoints من الثيم.

### 2.5 النماذج (Forms)
- `react-hook-form` و`zod` مستخدمتان في الدخول والتسجيل فقط، أما `TodoDetailsDialog` و`SprintDialog` ونماذج الـ AI فتعتمد حالات يدوية ومقارنة `JSON.stringify` وتعطيل لقاعدة eslint (`set-state-in-effect`). توحيد كل النماذج على `react-hook-form` مع `zod` يعطي `isDirty` جاهزاً للتحقق من التعديلات غير المحفوظة، ويسهّل ربط أخطاء الخادم عبر `setError`.
- حقل الـ labels نص مفصول بفواصل. الأفضل حقل Chips يعتمد `Autocomplete freeSolo multiple` ويقترح الـ labels المستخدمة سابقاً في المشروع.

### 2.6 React Query
- `useMemo` في `BacklogPage.tsx:718` لا يفيد، لأن `plannedSprints` مصفوفة جديدة في كل render.
- جلب قائمة منفصلة لكل سبرنت مخطط (`useQueriesForSprints`) يعني N طلباً. البديل جلب كل todos المشروع مرة واحدة ثم تجميعها حسب `sprintId` على العميل.
- كتابة مصنع موحد للـ mutations (أو `onSettled` مشترك) بدل تكرار 4 إلى 5 استدعاءات `invalidateQueries` في كل hook.
- تفعيل `@tanstack/react-query-devtools` في وضع التطوير.

### 2.7 الأداء والبناء
- **تقسيم الكود (code splitting)** عبر `React.lazy` لكل صفحة، وخاصة `AssistantDrawer` و`react-markdown`، لأنهما لا يلزمان عند فتح التطبيق.
- إعداد `manualChunks` في `vite.config.ts` لفصل `@mui` و`dnd-kit` و`react-markdown`.
- الخط Inter يُحمَّل عبر `@import` من Google Fonts داخل CSS، وهذا يحجب العرض. البديل `@fontsource-variable/inter` محلياً أو `<link rel="preconnect">` في `index.html`.
- استيراد الأيقونات بالاسم من `@mui/icons-material` مقبول مع Vite، لكن يجب التأكد من الـ tree-shaking بعد تقسيم الكود (مثلاً عبر `rollup-plugin-visualizer`).

### 2.8 الجودة والاختبارات
- لا توجد أي اختبارات. المقترح:
  - **Vitest + Testing Library** لـ: `useMoveTodo` (منطق الترتيب المتفائل)، و`parseListId`، و`api/client` (401 ورسائل الأخطاء)، ونماذج الدخول والتسجيل.
  - **MSW** لمحاكاة الـ API.
  - **Playwright** لاختبار رحلة كاملة: تسجيل، ثم إنشاء مشروع، ثم مهمة، ثم سبرنت، ثم اللوحة، ثم إكمال السبرنت.
- إضافة `prettier` (التنسيق الحالي غير متسق، مثل `useCreateTodo.ts` و`router.tsx`) وسكربت `typecheck`، وتشغيل lint وtypecheck وtest في CI (GitHub Actions).
- إضافة **Error Boundary** على مستوى المسار عبر `errorElement` في `createBrowserRouter`، لأن أي استثناء أثناء العرض الآن يُسقط التطبيق كله بشاشة بيضاء.

---

## ثالثاً: تحسينات الواجهة وتجربة المستخدم (UI/UX)

### 3.1 عامة
- **هياكل تحميل (Skeletons)** بدل `LoadingSpinner` الذي يملأ الصفحة، في قائمة المشاريع والـ backlog واللوحة. الشكل يبقى ثابتاً ولا "يقفز" المحتوى.
- **توحيد عرض الأخطاء.** حالياً بعض الأخطاء تظهر في `Alert` أعلى الصفحة وبعضها في toast. القاعدة المقترحة: أخطاء الإجراءات (نقل، حذف) في toast، وأخطاء الحقول تحت الحقل، وأخطاء التحميل في `ErrorState`.
- **عنوان المتصفح لكل صفحة** (`Backlog · KAN · Kanbot`)، وهو غير موجود الآن.
- **رسائل نجاح قصيرة** بعد إنشاء أو حذف أو نقل، مع زر Undo للحذف والنقل.
- **حفظ حالة الفلاتر في الرابط** (`?q=&priority=&type=`) عبر `useSearchParams`، فيمكن مشاركة الرابط والرجوع إليه.
- **صفحة 404 داخل الـ layout** عندما يكون `projectId` غير موجود. حالياً تظهر الصفحة بقائمة جانبية فارغة.

### 3.2 القائمة الجانبية (Sidebar)
- مبدّل المشروع (`Select`) **وقائمة المشاريع تحته يعرضان الشيء نفسه مرتين**. يكفي واحد منهما: إما Select مع بحث، أو قائمة مع أحدث 5 مشاريع وزر "All projects".
- إمكانية طي الشريط الجانبي إلى أيقونات فقط على الشاشات المتوسطة (`mini variant`)، مع حفظ الحالة.
- منطقة المستخدم `Box onClick` لا يمكن الوصول إليها بلوحة المفاتيح، ويجب أن تكون `ButtonBase`، وكذلك الشعار (يُفضَّل أن يكون `Link`).
- نقل زر تبديل الثيم إلى قائمة المستخدم على سطح المكتب، وإضافة عناصر مثل "الملف الشخصي" و"اختصارات لوحة المفاتيح".
- عنصر "AI Assistant" في القائمة مسجّل بمسار وهمي `/projects/:id/ai`، والأفضل فصله كزر إجراء وليس رابط تنقل.

### 3.3 صفحة المشاريع
- بحث وترتيب (الأحدث، الاسم، الأكثر نشاطاً) عند وجود مشاريع كثيرة.
- إظهار تقدم السبرنت النشط على بطاقة المشروع (شريط صغير بنسبة الإنجاز).
- إمكانية تثبيت المشاريع المفضلة (تُحفظ في `localStorage`).

### 3.4 الـ Backlog
- **تحديد متعدد (bulk select)**: checkbox لكل صف وشريط إجراءات يظهر عند التحديد (نقل إلى سبرنت، تغيير الأولوية، حذف).
- **السحب على الهاتف** يعتمد ضغطاً مطوّلاً، ويحتاج تلميحاً مرئياً (أيقونة مقبض واضحة) لأن المستخدم لا يعرف ذلك.
- **DragOverlay** يعرض العنوان فقط. الأفضل أن يطابق شكل الصف (المفتاح والنوع والأولوية والنقاط) مع ظل وإمالة خفيفة.
- **زر "Create todo" في الحالة الفارغة** يبحث عن الحقل عبر `querySelector` بالـ placeholder، وهذا هش. الأفضل `ref` يُمرَّر إلى `QuickCreateTodo`.
- **إنشاء سريع ذكي**: صيغة مثل `Fix login bug !high #auth 3pts` تُحلَّل إلى نوع وأولوية وlabels ونقاط.
- **أعمدة اختيارية أو عرض مضغوط** (compact / comfortable density).
- إظهار **مجموع النقاط مقارنةً بسعة السبرنت** في رأس كل سبرنت مخطط، مع تحذير لوني عند تجاوز السعة.
- زر **"مسح الفلاتر"** وعدد النتائج عند تفعيل البحث.

### 3.5 لوحة السبرنت (Board)
- **`gridAutoRows: '1fr'`** يجعل كل الأعمدة بطول أطول عمود. الأفضل أعمدة بارتفاع الشاشة مع تمرير داخلي (`overflow-y: auto`) وعنوان عمود ثابت (sticky).
- على الهاتف تُعرض الأعمدة فوق بعضها. الأفضل **تمرير أفقي مع scroll-snap** (القيمة `scrollSnapAlign` موجودة لكن الحاوية ليست أفقية) أو **تبويبات للأعمدة**.
- إضافة `DragOverlay` حتى لا تُقصّ البطاقة بسبب `overflow: hidden` على العمود.
- عرض **مجموع النقاط في كل عمود** إلى جانب العدد.
- **فلترة اللوحة** حسب النوع أو الأولوية أو الـ label، و"إخفاء المهام المكتملة".
- **مؤشر تأخير**: لون أحمر لتاريخ الاستحقاق المتجاوز على البطاقة، وشارة "X days overdue" في رأس السبرنت (النص موجود، لكن بدون تمييز لوني).
- **Burndown chart** صغير في رأس السبرنت (من `startDate` و`endDate` والنقاط المنجزة).
- احتفال صغير (confetti أو رسالة) عند نقل آخر مهمة إلى Done.

### 3.6 نافذة تفاصيل المهمة
- على الشاشات الكبيرة **لوحة جانبية (side panel)** بدل Modal، تبقى معها القائمة أو اللوحة ظاهرة (المتطلب BL-3 يسمح بذلك).
- **رابط مباشر للمهمة** (`/projects/:id/backlog?todo=KAN-12`) لفتح المهمة من الرابط ومشاركتها.
- **محرر Markdown** للوصف مع معاينة، لأن الوصف يُعرض الآن نصاً خاماً.
- **حفظ تلقائي** أو اختصار `Ctrl+Enter` للحفظ.
- التنقل بين المهام (السابق والتالي) من داخل النافذة.
- إظهار `createdAt` و`updatedAt` بصيغة نسبية ("منذ ساعتين").

### 3.7 مساعد الذكاء الاصطناعي
- **إلغاء الطلب** (AbortController) أثناء "thinking…"، لأن المستخدم الآن ينتظر بلا خيار.
- **نسخ الرد** وإعادة توليد آخر رد.
- **حفظ المحادثة لكل مشروع** في `sessionStorage` حتى لا تضيع عند إعادة تحميل الصفحة.
- إمكانية **توسيع الدرج** إلى عرض أكبر أو ملء الشاشة لقراءة الردود الطويلة.
- **تمييز الكود** في ردود Markdown (`rehype-highlight`) ودعم الجداول (`remark-gfm`).
- اقتراحات أسئلة جاهزة (chips) في المحادثة الفارغة، مثل "ما أكثر المهام تأخراً؟" و"لخّص الـ backlog".
- في "Generate todos": زر "Regenerate" مع الإبقاء على المسودات المعدّلة، وإمكانية سحب المسودات لترتيبها قبل الإضافة.

### 3.8 الوصولية (Accessibility)
- عناصر تفاعلية على `Box` أو `Card` بـ `onClick` فقط (منطقة المستخدم، الشعار، بطاقات اللوحة). يجب تحويلها إلى `ButtonBase` أو `Link`.
- **إعلانات dnd-kit**: تمرير `accessibility.announcements` إلى `DndContext` بنصوص مفهومة ("تم نقل KAN-12 إلى In Review").
- منطقة `aria-live="polite"` لنتائج البحث ولحالة "AI is thinking".
- **رابط "Skip to content"**: المتغير `--skip-link-bg` معرَّف في CSS لكن الرابط غير موجود.
- احترام `prefers-reduced-motion` في انتقالات الـ Collapse والسحب.
- فحص التباين في الوضع الداكن، خاصة `text.secondary` على `custom.sectionHeader`.

### 3.9 اختصارات لوحة المفاتيح
- `C` لإنشاء مهمة، و`/` للتركيز على البحث، و`G B` و`G S` للتنقل بين الصفحات، و`?` لعرض قائمة الاختصارات، و`Ctrl+K` لفتح **Command Palette** (البحث عن مهمة أو مشروع أو إجراء).

---

## رابعاً: ميزات إضافية مقترحة (من الواجهة فقط، بدون تعديل الباك إند)

1. **Command Palette** (`Ctrl+K`): بحث شامل في المشاريع والمهام والأوامر.
2. **Dashboard للمشروع**: سرعة الفريق (velocity) عبر السبرنتات المكتملة، وتوزيع المهام حسب النوع والأولوية، ومتوسط نسبة الإنجاز. كل ذلك يُحسب من بيانات `sprints` الموجودة.
3. **تصدير**: السبرنت أو الـ backlog كملف CSV أو Markdown، وملخص الـ AI كـ PDF أو بنسخ للحافظة.
4. **وضع التركيز (Focus mode)**: عرض مهام "In Progress" فقط بخط كبير.
5. **PWA**: manifest وservice worker لتثبيت التطبيق والعمل على الهاتف كتطبيق.
6. **تعدد اللغات (i18n) مع RTL**: المتطلبات الأصلية تطلب الإنجليزية فقط، لكن إن أردتم دعم العربية فالبنية مناسبة (`react-i18next` مع `stylis-plugin-rtl` لـ MUI).
7. **تخصيص الثيم**: اختيار لون أساسي (accent) من بضعة ألوان، يُحفظ مع وضع الفاتح والداكن.

---

## خامساً: ترتيب التنفيذ المقترح

| المرحلة | المحتوى | المدة التقريبية |
|---|---|---|
| **1. إصلاحات** ✅ | البنود 1 إلى 14 من القسم الأول | 2–3 أيام |
| **2. تنظيف وبنية** ✅ | 2.1، 2.2، 2.4، تفكيك `AssistantDrawer` و`BacklogPage`، Error Boundary، code splitting | 3–4 أيام |
| **3. نماذج واختبارات** ✅ | 2.5 (react-hook-form في كل مكان)، Vitest مع MSW، CI | 2–3 أيام |
| **4. واجهة أساسية** ✅ | Skeletons، توحيد الأخطاء، الفلاتر في الرابط، تحسين اللوحة (3.5)، القائمة الجانبية، الوصولية | 4–5 أيام |
| **5. ميزات** | Bulk select، Side panel للمهمة، Command Palette، Dashboard، اختصارات | حسب الأولوية |

### حالة المرحلة الثانية (منفّذة)

- **2.1 حذف الكود الميت**: حذف `AppShell` و`Sidebar` و`ProjectSwitcher` و`RootLayout` و`useProjectSelection` و`ProjectSelectionContext` و`projectHelpers` و`App.css`، وإزالة الحزم غير المستخدمة `axios` و`zustand` و`react-router`.
- **2.2 البنية**: نقل `ProjectCard` و`ProjectFormDialog` إلى `features/projects/components`، وتوحيد طبقة الـ API على `api.get/post/patch/delete`.
- **2.4 توحيد الأنماط**:
  - `lib/sprintFormat.ts` و`lib/labels.ts` لتنسيق التواريخ والتسميات.
  - `useDndSensors` و`useTodoDetails` و`useSprintSummary`.
  - `SprintSummaryContent` لعرض الملخص.
  - `nextSprintName` لاسم السبرنت الافتراضي.
- **تفكيك الملفات الكبيرة**:
  - `BoardPage`: إلى `BoardColumn` و`BoardTodoCard` و`SprintBoardHeader` و`SprintSummaryDialog`.
  - `BacklogPage`: إلى `BacklogToolbar` و`BacklogSection` و`useBacklogDnd`.
  - `AppLayout`: إلى `AppSidebar`.
  - `AssistantDrawer` (1300 سطر): إلى `AssistantProvider` و`AssistantDrawer` و`GenerateTodosDialog` و`PlanSprintDialog` و`useAssistantChat` و`useAiStatus`، مع `useMutation` بدل حالات التحميل اليدوية.
- **Error Boundary**: `RouteErrorPage` عبر `errorElement` في الراوتر، ويكشف فشل تحميل نسخة قديمة ويقترح إعادة التحميل.
- **Code splitting**: الصفحات ومكوّنات الـ AI تُحمَّل عند الحاجة، فانخفضت الحزمة الأساسية من 1,133 KB (345 KB gzip) إلى 494 KB (154 KB gzip).

### حالة المرحلة الثالثة (منفّذة)

- **2.5 النماذج**:
  - نافذة تفاصيل المهمة، ونافذة السبرنت، ونافذة المشروع، ومدخلات نافذتي الـ AI (توليد المهام وتخطيط السبرنت) صارت كلها على `react-hook-form` مع `zod`.
  - حدود التحقق في الواجهة مطابقة لحدود الخادم، وأخطاء الخادم تظهر تحت الحقل المعني عبر `applyServerErrors`.
  - حُذفت مقارنة `JSON.stringify` وتعطيلات eslint، وصار التحذير من التعديلات غير المحفوظة يعتمد `isDirty`.
  - حقل الـ labels صار Chips، تضيف label بالضغط على Enter أو بالفاصلة، مع اقتراح الـ labels المستخدمة في المشروع.
  - مكوّنات مشتركة في `components/form/FormFields.tsx`: `FormTextField` و`FormSelect` و`FormChipsField`.
- **2.8 الاختبارات**: إعداد Vitest وTesting Library وMSW، مع 53 اختباراً تغطي:
  - `api/client`: أخطاء 401 المتزامنة، ورسائل الأخطاء، وانقطاع الشبكة.
  - `useMoveTodo`: الترتيب المتفائل والتراجع عند الفشل.
  - ذاكرة المهام المؤقتة (`todoCache`)، و`parseListId`، وتنسيق السبرنت.
  - مخططات النماذج (schemas).
  - صفحة الدخول، ونافذة تفاصيل المهمة، ونافذة السبرنت، ونافذة المشروع.
- **CI**: ملف `.github/workflows/client.yml` يشغّل lint وtypecheck والاختبارات مع التغطية والبناء عند كل push أو PR يمس `client/`.
- **سكربتات npm جديدة**: `test` و`test:watch` و`coverage` و`typecheck`.
- **لم يُنفّذ بعد**:
  - Playwright لاختبار رحلة كاملة، لأنه يحتاج خادماً وقاعدة بيانات اختبارية.
  - `prettier`، لأنه سيعيد تنسيق كل الملفات في commit واحد كبير. الأفضل إضافته في commit مستقل.

### حالة المرحلة الرابعة (منفّذة)

- **التصميم الجديد (Refined blue، أزرار Rounded)**، حسب `docs/UI-UX-PROPOSAL.ar.md`:
  - ألوان وخطوط ونصف أقطار موحّدة في `theme/theme.ts` (`RADIUS`)، للوضعين الفاتح والداكن.
  - الـ labels فوق الحقول في كل النماذج، وحلقة تركيز واضحة على كل عنصر تفاعلي.
  - شارات النوع والأولوية بألوان أهدأ مع أيقونات ملوّنة (`TypeBadge` و`PriorityBadge` و`PointsBadge`).
  - أزرار الذكاء الاصطناعي محايدة، والتمييز فقط في أيقونة متدرّجة (`AiButton` و`AiMenuButton`).
- **بطاقة اللوحة**: صف للمفتاح والقائمة، ثم العنوان، ثم صف واحد للشارات وتاريخ الاستحقاق والنقاط في اليمين، فلا تنكسر النقاط إلى سطر جديد.
- **Skeletons**: للـ Backlog واللوحة والمشاريع، وأثناء تحميل الصفحات.
- **توحيد الأخطاء**: أخطاء العمليات تظهر في toast بدل Alert ثابت أعلى الصفحة، مع رسالة نجاح عند الحذف.
- **الفلاتر في الرابط**: البحث والأولوية والنوع في `?q=&priority=&type=`، ويمكن مشاركتها أو الرجوع إليها.
- **النوافذ**: رأس موحّد `DialogHeader` (عنوان، وسطر وصف، وزر إغلاق)، وأزرار بأسماء واضحة مع حالة `loading`.
  - نافذة المهمة بعمودين: العنوان والوصف يساراً، والخصائص في لوحة يمين. الحفظ بـ Ctrl+Enter.
  - حقل السبرنت يُظهر «Backlog» بدل فراغ، والحقول تعرض أيقونات النوع والأولوية والحالة.
- **3.5 اللوحة**: أعمدة تمرَّر داخلياً، وعدّاد ونقاط لكل عمود، ومنطقة إفلات واضحة للعمود الفارغ، وتمرير أفقي بالتقاط على الجوال، والمدة المتأخرة بالأحمر.
- **3.2 القائمة الجانبية**: حُذفت قائمة المشاريع المكررة (يبقى المبدّل)، وروابط المشروع تختفي إذا لم يُختر مشروع، والمساعد صار إجراءً لا صفحة، وتبديل الوضع الداكن في قائمة الحساب.
- **3.8 الوصولية**: رابط «Skip to content»، ونقل التركيز إلى المحتوى عند تغيير الصفحة، وعناوين تبويب لكل صفحة، واحترام `prefers-reduced-motion`.

### إعادة تصميم النوافذ والواجهات المتبقية (منفّذة)

- **نوافذ التأكيد** (`ConfirmDialog` و`ConfirmPreviews`): تعرض الشيء المتأثر نفسه، ثم سؤالاً قصيراً وزرّين متساويين. التركيز يبدأ على الخيار الآمن، وحذف المشروع يتطلب كتابة مفتاحه.
- **المشاريع**: البطاقة كلها رابط، مع السبرنت النشط وتقدّمه وتأخّره، وبطاقة «New project» في الشبكة.
- **المساعد**: لوحة عائمة بترحيب واقتراحات، وفقاعات بالألوان نفسها، ومؤشر كتابة، وبطاقات للمهام المذكورة في الرد (`mentionedTodos`).
- **النماذج**: معاينة مفاتيح المهام عند إنشاء مشروع، واختيار مدة السبرنت عند البدء.
- **إكمال السبرنت**: المنجز وغير المنجز، ووجهة المهام المتبقية، وقائمة بها.
- **نوافذ الـ AI**: تعديل المسودات في مكانها، وخطة السبرنت بثلاثة أعمدة مع شريط السعة.
- **القوائم والرسائل**: «Move to sprint» و«Copy key»، ورسائل أسفل اليسار مع Undo وRetry، والأخطاء تبقى حتى تُغلق.
- **لون النص الثانوي**: استُبدل `color="text.secondary"` بـ `textSecondary`، لأن MUI v9 يتجاهل الأول.
- **لم يُنفّذ**: صفحة السبرنتات، لأن تصميمها لم يُعتمد بعد.
