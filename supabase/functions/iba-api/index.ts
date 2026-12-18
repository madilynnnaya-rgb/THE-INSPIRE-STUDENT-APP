import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

type Role = "super_admin" | "batch_admin" | "student";
type Ctx = { user: any | null; profile: any | null; token: string; admin: any; auth: any };
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const APP_ORIGIN = Deno.env.get("PUBLIC_APP_ORIGIN") ?? "https://the-inspire-student-app.pages.dev";
const admin = createClient(SUPABASE_URL, SERVICE, { auth: { autoRefreshToken: false, persistSession: false } });
const authClient = createClient(SUPABASE_URL, ANON, { auth: { autoRefreshToken: false, persistSession: false } });

const cors = (origin: string | null) => ({
  "access-control-allow-origin": origin === APP_ORIGIN ? APP_ORIGIN : APP_ORIGIN,
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
  "access-control-allow-methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
  "vary": "Origin",
});
const json = (data: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...cors(origin) },
  });
const fail = (message: string, status = 400, origin: string | null = null) => json({ error: message }, status, origin);
const textHash = async (value: string) => {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, "0")).join("");
};
const randomToken = () => `${crypto.randomUUID().replaceAll("-", "")}${crypto.randomUUID().replaceAll("-", "")}`;
const hmacHex = async (value: string) => {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(SERVICE), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return [...new Uint8Array(signature)].map((x) => x.toString(16).padStart(2, "0")).join("");
};
const typingNonce = (sessionId: string, userId: string) => hmacHex(`typing-session:${sessionId}:${userId}`);

const pktParts = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit",
    weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const v = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const weekdays: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    dateStr: `${v.year}-${v.month}-${v.day}`,
    weekday: weekdays[v.weekday] ?? 0,
    minutesOfDay: Number(v.hour) * 60 + Number(v.minute),
    seconds: Number(v.second),
    secondsIntoMinute: Number(v.second),
    formattedDate: new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Karachi",weekday:"short",month:"short",day:"numeric"}).format(date),
    formattedTime: `${Number(v.hour) % 12 || 12}:${v.minute} ${Number(v.hour) >= 12 ? "PM" : "AM"} PKT`,
  };
};
const minutes = (time: string) => {
  const [h, m] = String(time).slice(0, 5).split(":").map(Number);
  return h * 60 + m;
};
const uiBatchId = (sortOrder: number) => `BATCH_${sortOrder}`;
const courseId = (slug: string) => ({
  "bilingual-typing-office-automation": "bilingual-typing",
  "ai-website-development": "ai-website-dev",
  "android-app-development": "android-app-dev",
} as Record<string, string>)[slug] ?? slug;
const safeUser = async (ctx: Ctx) => {
  const batch = ctx.profile?.assigned_batch_id
    ? await admin.from("batches").select("sort_order,code,group_label,start_time,end_time").eq("id", ctx.profile.assigned_batch_id).maybeSingle()
    : { data: null };
  return {
    id: ctx.user.id,
    username: ctx.profile.student_code || ctx.user.email?.split("@")[0] || ctx.user.id,
    fullName: ctx.profile.full_name,
    email: ctx.user.email ?? "",
    role: ctx.profile.role,
    batchScope: batch.data ? uiBatchId(batch.data.sort_order) : null,
    mustChangePassword: Boolean(ctx.profile.must_change_password),
  };
};
async function context(req: Request): Promise<{ ctx?: Ctx; error?: Response }> {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    // Anonymous requests use the publishable API key in the apikey header.
    // User sessions still require a valid Supabase Auth JWT below.
    const apiKey = req.headers.get("apikey") ?? "";
    if (apiKey === ANON || apiKey.startsWith("sb_publishable_")) {
      return { ctx: { user: null, profile: null, token: apiKey, admin, auth: authClient } };
    }
    return { error: fail("Authentication required.", 401, req.headers.get("origin")) };
  }
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data.user) {
    if (token === ANON) return { ctx: { user: null, profile: null, token, admin, auth: authClient } };
    return { error: fail("Your session is invalid or expired. Please sign in again.", 401, req.headers.get("origin")) };
  }
  const { data: profile, error: profileError } = await admin.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
  if (profileError || !profile) return { error: fail("Academy profile is not provisioned for this account.", 403, req.headers.get("origin")) };
  if (profile.account_status !== "active") return { error: fail("This academy account is not active. Contact the academy administrator.", 403, req.headers.get("origin")) };
  return { ctx: { user: data.user, profile, token, admin, auth: authClient } };
}
function requireRole(ctx: Ctx, roles: Role[]) {
  if (!ctx.user || !ctx.profile || !roles.includes(ctx.profile.role)) return fail("You do not have permission to access this resource.", 403);
  return null;
}
function batchAllowed(ctx: Ctx, batchId: string | null) {
  if (ctx.profile.role === "super_admin") return true;
  return Boolean(batchId && batchId === ctx.profile.assigned_batch_id);
}
async function getBatch(ctx: Ctx) {
  if (!ctx.profile?.assigned_batch_id) return null;
  const { data } = await admin.from("batches").select("*").eq("id", ctx.profile.assigned_batch_id).maybeSingle();
  return data;
}
async function logAudit(ctx: Ctx, action: string, table: string | null, id: string | null, batchId: string | null, before: unknown, after: unknown, reason?: string) {
  const { error } = await admin.rpc("record_admin_audit", {
    p_actor_id: ctx.user.id,
    p_actor_role: ctx.profile.role,
    p_action_type: action,
    p_entity_table: table,
    p_entity_id: id,
    p_batch_id: batchId,
    p_before_state: before ?? null,
    p_after_state: after ?? null,
    p_reason: reason ?? null,
  });
  if (error) throw new Error(`Audit write failed: ${error.message}`);
}
async function getStudentRows(ctx: Ctx, filters: Record<string, string> = {}) {
  let q = admin.from("profiles").select("*").eq("role", "student").order("full_name");
  if (ctx.profile.role === "batch_admin") q = q.eq("assigned_batch_id", ctx.profile.assigned_batch_id);
  if (filters.batchId && filters.batchId !== "ALL") {
    const { data: b } = await admin.from("batches").select("id").eq("sort_order", Number(filters.batchId.replace("BATCH_", ""))).maybeSingle();
    if (b) q = q.eq("assigned_batch_id", b.id);
  }
  if (filters.search) q = q.or(`full_name.ilike.%${filters.search}%,student_code.ilike.%${filters.search}%,phone.ilike.%${filters.search}%`);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}
async function enrichStudent(profile: any) {
  const [batchRes,enrollRes,attendanceRes,typingRes,feeRes,paymentsRes,badgeRes,rankRes,coursesRes,modulesRes,roundAttempts] = await Promise.all([
    profile.assigned_batch_id ? admin.from("batches").select("*").eq("id",profile.assigned_batch_id).maybeSingle() : Promise.resolve({data:null}),
    admin.from("student_enrollments").select("course_id,module_id,status").eq("student_id",profile.id).eq("status","active"),
    admin.from("attendance_records").select("status,late_minutes").eq("student_id",profile.id),
    admin.from("typing_sessions").select("language,official_wpm,official_accuracy,status").eq("student_id",profile.id).eq("status","completed"),
    admin.from("fee_plans").select("total_fee,discount_amount,adjustment_amount,status").eq("student_id",profile.id).order("created_at",{ascending:false}).limit(1).maybeSingle(),
    admin.from("fee_payments").select("amount_paid,status").eq("student_id",profile.id),
    admin.from("student_badges").select("badge_kind,tier,level_number").eq("student_id",profile.id),
    admin.from("ranking_snapshots").select("composite_score,typing_score,tests_score,diary_score,attendance_score,punctuality_score").eq("student_id",profile.id).order("computed_at",{ascending:false}).limit(1).maybeSingle(),
    admin.from("courses").select("id,slug"),
    admin.from("course_modules").select("id,slug"),
    admin.from("typing_course_attempts").select("round_id,passed").eq("student_id",profile.id).eq("passed",true),
  ]);
  const batch=batchRes.data;
  const enrollments=enrollRes.data??[];
  const attendance=attendanceRes.data??[];
  const typing=typingRes.data??[];
  const payments=(paymentsRes.data??[]).filter((p:any)=>p.status!=="voided");
  const courseById=new Map((coursesRes.data??[]).map((x:any)=>[x.id,x.slug]));
  const moduleById=new Map((modulesRes.data??[]).map((x:any)=>[x.id,x.slug]));
  const enrolledCourses=[...new Set(enrollments.map((e:any)=>courseId(courseById.get(e.course_id)??"")).filter(Boolean))];
  const msOfficeModules=[...new Set(enrollments.filter((e:any)=>e.module_id).map((e:any)=>{
    const slug=moduleById.get(e.module_id);
    return slug==="powerpoint"?"PowerPoint":slug==="excel"?"Excel":slug==="word"?"Word":null;
  }).filter(Boolean))];
  const present=attendance.filter((a:any)=>a.status==="present"||a.status==="late").length;
  const eligible=attendance.filter((a:any)=>["present","late","absent"].includes(a.status)).length;
  const en=typing.filter((t:any)=>t.language==="en");
  const ur=typing.filter((t:any)=>t.language==="ur");
  const avg=(arr:any[],field:string)=>arr.length?arr.reduce((n,x)=>n+Number(x[field]??0),0)/arr.length:0;
  const ranking=rankRes.data;
  const plan=feeRes.data;
  const paid=payments.reduce((n:number,p:any)=>n+Number(p.amount_paid??0),0);
  const total=plan?Math.max(0,Number(plan.total_fee??0)-Number(plan.discount_amount??0)-Number(plan.adjustment_amount??0)):0;
  const duration=Number(profile.course_duration_months??0);
  const roundIds=[...new Set((roundAttempts.data??[]).map((a:any)=>a.round_id))];
  const {data:roundRows}=roundIds.length?await admin.from("typing_course_rounds").select("id,round_number").in("id",roundIds):{data:[]};
  const completedRounds=(roundRows??[]).map((x:any)=>x.round_number).sort((a:number,b:number)=>a-b);
  const badges=badgeRes.data??[];
  return {
    id:profile.id,rollNo:profile.student_code??"",fullName:profile.full_name,
    fatherName:profile.father_name??"",batchId:batch?uiBatchId(batch.sort_order):"",
    enrolledCourses,msOfficeModules,
    status:profile.account_status==="active"?"active":"inactive",
    accountStatus:profile.account_status,
    studentPhone:profile.phone??"",guardianPhone:profile.father_phone??"",
    admissionDate:profile.admission_date??undefined,courseDurationMonths:profile.course_duration_months??null,
    monthlyFeePkr:duration?Math.round(total/duration):0,
    englishWpm:Math.round(avg(en,"official_wpm")),englishAccuracy:Number(avg(en,"official_accuracy").toFixed(1)),
    urduWpm:Math.round(avg(ur,"official_wpm")),urduAccuracy:Number(avg(ur,"official_accuracy").toFixed(1)),
    dailyTestAvgPct:Number(ranking?.tests_score??0),diaryCompletionPct:Number(ranking?.diary_score??0),
    attendancePct:eligible?Number(((present/eligible)*100).toFixed(1)):100,
    lateMinutesTotal:attendance.reduce((n:number,a:any)=>n+Number(a.late_minutes??0),0),
    completedCatARounds:completedRounds,catAQualifyingLessons:0,typingCourseLevel:completedRounds.length?Math.max(...completedRounds):0,
    compositeScore:Number(ranking?.composite_score??0),
    compositeBreakdown:{
      total:Number(ranking?.composite_score??0),typingComponent:Number((Number(ranking?.typing_score??0)*0.35).toFixed(2)),
      testsAndDiaryComponent:Number((Number(ranking?.tests_score??0)*0.3+Number(ranking?.diary_score??0)*0.1).toFixed(2)),
      attendanceAndPunctualityComponent:Number((Number(ranking?.attendance_score??0)*0.15+Number(ranking?.punctuality_score??0)*0.1).toFixed(2)),
    },
    masteryBadge:badges.find((b:any)=>b.badge_kind==="overall_mastery")?.tier??"None",
    isSampleDemo:false,feesPaidPkr:paid,feesDuePkr:Math.max(0,total-paid),
    feeStatus:!plan?"unconfigured":total<=paid?"Paid":paid>0?"Partial":"Due",
  };
}
const englishPassage = "Digital skills create practical opportunities when learners practise consistently. Build accuracy first, keep a steady rhythm, and review every mistake. Small improvements each day can become strong professional habits.";
const urduPassage = "ڈیجیٹل مہارتیں مسلسل مشق سے بہتر ہوتی ہیں۔ پہلے درستگی پر توجہ دیں، پھر رفتار بڑھائیں۔ ہر غلطی کا جائزہ لیں اور روزانہ تھوڑی بہتری کی کوشش کریں۔";
async function createActivation(userId: string, portal: "student" | "admin", actorId: string | null) {
  const token = randomToken();
  const tokenHash = await textHash(token);
  const now = new Date().toISOString();
  await admin.from("account_activation_tokens").update({ used_at: now }).eq("user_id", userId).is("used_at", null);
  const { error } = await admin.from("account_activation_tokens").insert({
    user_id: userId, token_hash: tokenHash, expected_portal: portal,
    expires_at: new Date(Date.now() + 7 * 86400000).toISOString(), created_by: actorId,
  });
  if (error) throw error;
  return `${portal === "student" ? "/student/login" : "/admin/login"}?activate=${encodeURIComponent(token)}`;
}
async function batchFromUi(value: string) {
  const order = Number(String(value).replace("BATCH_", ""));
  if (![1,2,3,4].includes(order)) return null;
  const { data } = await admin.from("batches").select("*").eq("sort_order", order).maybeSingle();
  return data;
}
async function courseFromUi(value: string) {
  const map: Record<string,string> = {
    "bilingual-typing":"bilingual-typing-office-automation",
    "ai-website-dev":"ai-website-development",
    "android-app-dev":"android-app-development",
  };
  const slug = map[value] ?? value;
  const { data } = await admin.from("courses").select("*").eq("slug", slug).maybeSingle();
  return data;
}
async function createStudent(ctx: Ctx, body: any) {
  const batch = await batchFromUi(String(body.batchId ?? ""));
  if (!batch || !batchAllowed(ctx, batch.id)) throw new Error("Selected batch is unavailable for your admin scope.");
  const fullName = String(body.fullName ?? "").trim();
  if (fullName.length < 2) throw new Error("Student full name is required.");
  const emailAlias = `${randomToken().slice(0,18)}@students.theinspire.local`;
  const tempPassword = randomToken() + "Aa1!";
  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email: emailAlias, password: tempPassword, email_confirm: true,
    user_metadata: { full_name: fullName, role: "student", provisioned_by: ctx.user.id },
  });
  if (authError || !authData.user) throw authError ?? new Error("Could not create student authentication account.");
  try {
    const { data: profile, error: profileError } = await admin.rpc("create_student_profile", {
      p_user_id: authData.user.id, p_full_name: fullName, p_batch_id: batch.id,
      p_phone: String(body.studentPhone ?? "").trim() || null,
      p_father_name: String(body.fatherName ?? "").trim() || null,
      p_father_phone: String(body.guardianPhone ?? "").trim() || null,
      p_admission_date: pktParts().dateStr,
      p_course_duration_months: body.courseDurationMonths ? Number(body.courseDurationMonths) : null,
      p_created_by: ctx.user.id,
    });
    if (profileError || !profile) throw profileError ?? new Error("Could not create student profile.");
    const enrolled = Array.isArray(body.enrolledCourses) ? body.enrolledCourses : [];
    const enrollmentRows: any[] = [];
    for (const item of enrolled) {
      const course = await courseFromUi(String(item));
      if (!course) continue;
      if (course.slug === "ms-office") {
        const modules = Array.isArray(body.msOfficeModules) ? body.msOfficeModules : [];
        for (const moduleName of modules) {
          const moduleSlug = String(moduleName).toLowerCase().replace(/\s+/g,"-");
          const { data: moduleRow } = await admin.from("course_modules").select("id").eq("course_id",course.id).eq("slug",moduleSlug).maybeSingle();
          if (moduleRow) enrollmentRows.push({student_id:profile.id,course_id:course.id,module_id:moduleRow.id,start_date:pktParts().dateStr,status:"active",assigned_by:ctx.user.id});
        }
      } else {
        enrollmentRows.push({student_id:profile.id,course_id:course.id,start_date:pktParts().dateStr,status:"active",assigned_by:ctx.user.id});
      }
    }
    if (enrollmentRows.length) {
      const {error:enrollError}=await admin.from("student_enrollments").insert(enrollmentRows);
      if(enrollError) throw enrollError;
    }
    const monthlyFee = Math.max(0,Number(body.monthlyFeePkr)||0);
    const duration = Math.max(1,Number(body.courseDurationMonths)||1);
    if(monthlyFee>0) {
      const {error:feeError}=await admin.from("fee_plans").insert({
        student_id:profile.id,currency:"PKR",total_fee:monthlyFee*duration,
        discount_amount:0,adjustment_amount:0,status:"active",
        effective_from:pktParts().dateStr,created_by:ctx.user.id,
      });
      if(feeError) throw feeError;
    }
    const activationPath=await createActivation(profile.id,"student",ctx.user.id);
    await logAudit(ctx,"student.created","profiles",profile.id,batch.id,null,{full_name:fullName,student_code:profile.student_code,assigned_batch_id:batch.id});
    return {student:await enrichStudent(profile),activationPath};
  } catch (error) {
    await admin.auth.admin.deleteUser(authData.user.id).catch(()=>{});
    throw error;
  }
}
async function createBatchAdmin(ctx: Ctx, body: any) {
  if(ctx.profile.role!=="super_admin") throw new Error("Only Super Admin can create Batch Admin accounts.");
  const batch=await batchFromUi(String(body.batchScope??""));
  const fullName=String(body.fullName??"").trim();
  const email=String(body.email??"").trim().toLowerCase();
  if(!batch||!fullName||!email.includes("@")) throw new Error("Name, valid email, and batch assignment are required.");
  const {data:existing}=await admin.from("profiles").select("id,account_status").eq("role","batch_admin").eq("assigned_batch_id",batch.id).maybeSingle();
  if(existing) throw new Error("A Batch Admin already exists for this batch. Reactivate or update that account instead.");
  const tempPassword=randomToken()+"Aa1!";
  const {data:authData,error:authError}=await admin.auth.admin.createUser({
    email,password:tempPassword,email_confirm:true,
    user_metadata:{full_name:fullName,role:"batch_admin",batch_scope:batch.id},
  });
  if(authError||!authData.user) throw authError??new Error("Could not create Batch Admin login.");
  try {
    const {data:profile,error}=await admin.from("profiles").insert({
      id:authData.user.id,role:"batch_admin",account_status:"pending_activation",
      full_name:fullName,phone:String(body.phone??"").trim()||null,
      assigned_batch_id:batch.id,created_by:ctx.user.id,must_change_password:true,
    }).select("*").single();
    if(error) throw error;
    const activationPath=await createActivation(profile.id,"admin",ctx.user.id);
    await logAudit(ctx,"batch_admin.created","profiles",profile.id,batch.id,null,{full_name:fullName,assigned_batch_id:batch.id});
    return {batchAdmin:{id:profile.id,fullName:profile.full_name,phone:profile.phone,batchScope:uiBatchId(batch.sort_order),status:profile.account_status},activationPath};
  } catch(error) {
    await admin.auth.admin.deleteUser(authData.user.id).catch(()=>{});
    throw error;
  }
}
async function publicHome() {
  const [courses, week, month, testimonials, showcase, homePage] = await Promise.all([
    admin.from("courses").select("id,slug,name_en,name_ur,category,sort_order").eq("is_active", true).order("sort_order"),
    admin.from("showcase_awards").select("*,profiles!showcase_awards_student_id_fkey(full_name,assigned_batch_id),ranking_snapshots(composite_score)").eq("award_type", "student_of_week").eq("status", "approved").order("published_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("showcase_awards").select("*,profiles!showcase_awards_student_id_fkey(full_name,assigned_batch_id),ranking_snapshots(composite_score)").eq("award_type", "student_of_month").eq("status", "approved").order("published_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("testimonials").select("id,display_name,quote_en,quote_ur,batch_id,course_title_en").eq("status", "approved").not("consent_recorded_at", "is", null).order("published_at", { ascending: false }).limit(8),
    admin.from("portfolio_items").select("id,title,item_type,external_url,student_id").eq("visibility", "public_showcase").eq("consent_status", "approved").eq("status", "published").limit(8),
    admin.from("site_pages").select("content_json").eq("page_key", "home").eq("locale", "en").eq("status", "published").maybeSingle(),
  ]);
  const batchName = async (batchId: string | null) => {
    if (!batchId) return "";
    const { data } = await admin.from("batches").select("sort_order").eq("id", batchId).maybeSingle();
    return data ? uiBatchId(data.sort_order) : "";
  };
  const award = async (a: any) => a ? {
    studentName: a.profiles?.full_name ?? "Student",
    batchId: await batchName(a.profiles?.assigned_batch_id ?? null),
    badge: a.award_type === "student_of_week" ? "Student of the Week" : "Student of the Month",
    score: Number(a.ranking_snapshots?.composite_score ?? 0),
    periodLabel: `${a.period_start ?? ""} – ${a.period_end ?? ""}`,
    isSample: false,
  } : null;
  const publishedTestimonials = await Promise.all((testimonials.data ?? []).map(async (t: any) => {
    const {data:b}=t.batch_id?await admin.from("batches").select("sort_order").eq("id",t.batch_id).maybeSingle():{data:null};
    return {id:t.id,studentName:t.display_name,batchId:b?uiBatchId(b.sort_order):"",courseTitle:t.course_title_en??"",quote:t.quote_en,quoteUr:t.quote_ur};
  }));
  const publishedShowcase = [];
  for (const item of showcase.data ?? []) {
    const { data: p } = await admin.from("profiles").select("full_name,assigned_batch_id").eq("id", item.student_id).maybeSingle();
    const { data: b } = p?.assigned_batch_id ? await admin.from("batches").select("sort_order").eq("id", p.assigned_batch_id).maybeSingle() : { data: null };
    publishedShowcase.push({
      id: item.id, title: item.title, courseId: "", studentName: p?.full_name ?? "Student",
      batchId: b ? uiBatchId(b.sort_order) : "", itemType: item.item_type, externalUrl: item.external_url ?? undefined,
    });
  }
  const content = homePage.data?.content_json ?? {};
  return {
    courses: (courses.data??[]).map((x:any)=>({id:courseId(x.slug),title:x.name_en,titleUr:x.name_ur,shortDesc:x.description_en??"",category:x.category,icon:x.metadata?.icon??"computer"})),
    siteSettings: {
      heroTagline: content.heroTagline ?? "Digital Skills • Freelancing • Practical Learning",
      heroHeading: content.heroHeading ?? "Build Your Future with Digital Skills",
      heroSubheading: content.heroSubheading ?? "Practical digital training for students in Sadiqabad.",
      announcementBanner: content.announcementBanner ?? "",
    },
    spotlights: { week: await award(week.data), month: await award(month.data) },
    publishedTestimonials,
    publishedShowcase,
  };
}
async function publicResources() {
  const { data, error } = await admin.from("blog_posts").select("id,slug,title_en,title_ur,excerpt_en,excerpt_ur,published_at,author_label,category,course_id").eq("status", "published").order("published_at", { ascending: false });
  if (error) throw error;
  return { articles: (data ?? []).map((p: any) => ({
    id: p.id, slug: p.slug, title: p.title_en, titleUr: p.title_ur || p.title_en,
    category: p.category ?? "Learning Resources", courseId: "", summary: p.excerpt_en ?? "", summaryUr: p.excerpt_ur || p.excerpt_en || "",
    readTime: "4 min", publishedAt: p.published_at ?? "",
  })) };
}
async function getStudent(ctx: Ctx) {
  if (ctx.profile.role !== "student") return null;
  return await enrichStudent(ctx.profile);
}
async function buildClassState(batch: any, now = pktParts(), holidayDates: string[] = []) {
  const batchId=uiBatchId(batch.sort_order);
  const startMin=minutes(batch.start_time);
  const endMin=minutes(batch.end_time);
  const block2Type=batch.sort_order===4?"MAGHRIB":"REVISION";
  const block2Label=batch.sort_order===4?"2. Maghrib Prayer":"2. Revision";
  const config={
    id:batchId,code:batch.code,label:`Batch ${batch.sort_order} — ${batch.group_label}`,
    gender:batch.group_label,startMin,endMin,
    timeRangeLabel:`${batch.start_time.slice(0,5)}–${batch.end_time.slice(0,5)}`,
    block2Type,block2Label,
  };
  const s=startMin;
  const blocks=[
    {index:1,type:"TYPING",title:"1. Daily Typing Practice",durationMin:20,startMin:s,endMin:s+20},
    {index:2,type:block2Type,title:block2Label,durationMin:25,startMin:s+20,endMin:s+45},
    {index:3,type:"DAILY_TEST",title:"3. Daily Lecture Test",durationMin:25,startMin:s+45,endMin:s+70},
    {index:4,type:"LIVE_LECTURE",title:"4. Live Lecture",durationMin:35,startMin:s+70,endMin:s+105},
    {index:5,type:"DIARY",title:"5. Daily Diary",durationMin:15,startMin:s+105,endMin:s+120},
  ];
  if(now.weekday===0||now.weekday===6||holidayDates.includes(now.dateStr)) return {batch:config,currentBlock:"WEEKEND_OR_HOLIDAY",activeBlockInfo:null,remainingSecondsInBlock:0,blocks,isBatchActive:false};
  const seconds=now.minutesOfDay*60+now.seconds;
  if(seconds<startMin*60) return {batch:config,currentBlock:"BEFORE_BATCH",activeBlockInfo:null,remainingSecondsInBlock:0,blocks,isBatchActive:false};
  if(seconds>=endMin*60) return {batch:config,currentBlock:"AFTER_BATCH",activeBlockInfo:null,remainingSecondsInBlock:0,blocks,isBatchActive:false};
  const active=blocks.find((b:any)=>seconds>=b.startMin*60&&seconds<b.endMin*60)??blocks[0];
  return {batch:config,currentBlock:active.type,activeBlockInfo:active,remainingSecondsInBlock:Math.max(0,active.endMin*60-seconds),blocks,isBatchActive:true};
}
async function previousLectureDate(batchId: string, dateStr: string) {
  const {data}=await admin.from("lectures").select("instructional_date").eq("batch_id",batchId).lt("instructional_date",dateStr).eq("status","published").order("instructional_date",{ascending:false}).limit(1).maybeSingle();
  return data?.instructional_date??"";
}
async function studentDashboard(ctx: Ctx) {
  const profile=ctx.profile;
  const batch=await getBatch(ctx);
  if(!batch) throw new Error("Student has no assigned batch.");
  const now=pktParts();
  const [holidays,attendance,diaries,announcements,rank,typingEligibility]=await Promise.all([
    admin.from("academy_holidays").select("holiday_date,title_en").eq("is_active",true).gte("holiday_date",now.dateStr).order("holiday_date").limit(20),
    admin.from("attendance_records").select("*").eq("student_id",profile.id).eq("instructional_date",now.dateStr).maybeSingle(),
    admin.from("daily_diary_entries").select("id").eq("student_id",profile.id).eq("instructional_date",now.dateStr).maybeSingle(),
    admin.from("announcements").select("*").eq("status","published").order("created_at",{ascending:false}).limit(20),
    admin.from("ranking_snapshots").select("*").eq("student_id",profile.id).order("computed_at",{ascending:false}).limit(1).maybeSingle(),
    getTypingEligibility(ctx),
  ]);
  const [todayTestRes]=await Promise.all([
    admin.from("daily_tests").select("*").eq("batch_id",batch.id).eq("scheduled_for_date",now.dateStr).in("status",["scheduled","active","closed"]).limit(1).maybeSingle(),
  ]);
  let todayTest=null;
  if(todayTestRes.data) {
    const {data:attempt}=await admin.from("daily_test_attempts").select("score_percent,status").eq("daily_test_id",todayTestRes.data.id).eq("student_id",profile.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
    const lectureDate=todayTestRes.data.lecture_id?await admin.from("lectures").select("instructional_date").eq("id",todayTestRes.data.lecture_id).maybeSingle():{data:null};
    todayTest={
      id:todayTestRes.data.id,title:todayTestRes.data.title_en??"Daily Lecture Test",
      questionCount:todayTestRes.data.question_count,lectureSourceDate:lectureDate.data?.instructional_date??"",
      attempted:Boolean(attempt&&attempt.status!=="in_progress"),
      attemptScorePct:attempt&&attempt.status!=="in_progress"?Number(attempt.score_percent??0):null,
    };
  }
  const announcementRows=(announcements.data??[]).filter((a:any)=>a.audience==="public"||(a.audience==="students"&&(!a.batch_id||a.batch_id===profile.assigned_batch_id)));
  const classState=await buildClassState(batch,now,(holidays.data??[]).map((h:any)=>h.holiday_date));
  const student=await enrichStudent(profile);
  student.presentDays=attendance.data?.status==="present"?1:0;
  student.lateDays=attendance.data?.status==="late"?1:0;
  return {
    student,pkt:now,classState,typingEligibility:typingEligibility.eligibility,
    completedTodayTyping:typingEligibility.completedTodayTyping,
    todayTest,diarySubmittedToday:Boolean(diaries.data),
    announcements:announcementRows.map((a:any)=>({id:a.id,title:a.title_en,body:a.body_en})),
    upcomingHolidays:(holidays.data??[]).map((h:any)=>h.holiday_date),
  };
}
async function studentClass(ctx: Ctx) {
  const batch=await getBatch(ctx);
  if(!batch) throw new Error("Student has no assigned batch.");
  const now=pktParts();
  const {data:holidays}=await admin.from("academy_holidays").select("holiday_date").eq("is_active",true);
  const classState=await buildClassState(batch,now,(holidays??[]).map((h:any)=>h.holiday_date));
  const prev=await previousLectureDate(batch.id,now.dateStr);
  return {student:await enrichStudent(ctx.profile),pkt:now,classState,previousInstructionalDay:prev};
}
async function studentAttendance(ctx: Ctx) {
  const [records,holidays,batch]=await Promise.all([
    admin.from("attendance_records").select("*").eq("student_id",ctx.user.id).order("instructional_date",{ascending:false}).limit(120),
    admin.from("academy_holidays").select("holiday_date").eq("is_active",true).order("holiday_date"),
    getBatch(ctx),
  ]);
  const statusMap:Record<string,string>={present:"Present",late:"Late",absent:"Absent",leave:"Approved Leave"};
  const batchConfig=batch?{
    id:uiBatchId(batch.sort_order),label:`Batch ${batch.sort_order} — ${batch.group_label}`,
    startMin:minutes(batch.start_time),endMin:minutes(batch.end_time),
    timeRangeLabel:`${batch.start_time.slice(0,5)}–${batch.end_time.slice(0,5)} PKT`,
  }:null;
  const entries=(records.data??[]).map((r:any)=>({
    id:r.id,dateStr:r.instructional_date,status:statusMap[r.status]??r.status,
    lateMinutes:r.late_minutes??0,checkInPkt:r.clock_in_at?new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Karachi",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(r.clock_in_at)):undefined,
    checkOutPkt:r.clock_out_at?new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Karachi",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(r.clock_out_at)):undefined,
    adminNote:r.admin_note??"",
  }));
  const student=await enrichStudent(ctx.profile);
  student.presentDays=entries.filter((x:any)=>x.status==="Present").length;
  student.lateDays=entries.filter((x:any)=>x.status==="Late").length;
  student.leaveDays=entries.filter((x:any)=>x.status==="Approved Leave").length;
  return {student,batch:batchConfig,records:entries,holidays:(holidays.data??[]).map((h:any)=>h.holiday_date)};
}
async function studentFees(ctx: Ctx) {
  const [plans,payments]=await Promise.all([
    admin.from("fee_plans").select("*").eq("student_id",ctx.user.id).order("created_at",{ascending:false}),
    admin.from("fee_payments").select("*").eq("student_id",ctx.user.id).order("paid_at",{ascending:false}),
  ]);
  const planIds=(plans.data??[]).map((p:any)=>p.id);
  const installments=planIds.length?await admin.from("fee_installments").select("*").in("fee_plan_id",planIds).order("due_date"):{data:[]};
  const totalDue=(plans.data??[]).reduce((n:number,p:any)=>n+Number(p.total_fee??0)-Number(p.discount_amount??0)-Number(p.adjustment_amount??0),0);
  const totalPaid=(payments.data??[]).filter((p:any)=>p.status!=="voided").reduce((n:number,p:any)=>n+Number(p.amount_paid??0),0);
  const student=await enrichStudent(ctx.profile);
  return {
    student:{...student,monthlyFeePkr:student.monthlyFeePkr,totalPaidPkr:totalPaid,balancePkr:Math.max(0,totalDue-totalPaid)},
    feePlans:plans.data??[],
    installments:(installments.data??[]).map((x:any)=>({id:x.id,periodLabel:x.period_label,dueDate:x.due_date,amountDuePkr:Number(x.amount_due),status:x.status})),
    transactions:(payments.data??[]).map((x:any)=>({id:x.id,receiptNo:x.receipt_number,amountPkr:Number(x.amount_paid),monthLabel:x.period_covered??"",method:x.payment_method??"",status:x.status==="voided"?"Voided":"Paid",paidAt:x.paid_at})),
    totalDuePkr:totalDue,totalPaidPkr:totalPaid,balancePkr:Math.max(0,totalDue-totalPaid),
  };
}
async function studentPortfolio(ctx: Ctx) {
  const [items,certs,media,courses]=await Promise.all([
    admin.from("portfolio_items").select("*").eq("student_id",ctx.user.id).order("created_at",{ascending:false}),
    admin.from("certificates").select("*").eq("student_id",ctx.user.id).order("issue_date",{ascending:false}),
    admin.from("media_objects").select("id,file_size_bytes,original_filename").eq("owner_id",ctx.user.id).eq("processing_status","ready"),
    admin.from("courses").select("id,slug"),
  ]);
  const mediaMap=new Map((media.data??[]).map((x:any)=>[x.id,x]));
  const courseById=new Map((courses.data??[]).map((x:any)=>[x.id,x.slug]));
  const usedBytes=(media.data??[]).reduce((n:number,x:any)=>n+Number(x.file_size_bytes??0),0);
  const mappedCertificates=await Promise.all((certs.data??[]).map(async(x:any)=>({
    id:x.id,credentialTitle:x.credential_title,issueDate:x.issue_date,
    codeHint:(await hmacHex("certificate:"+x.id)).slice(-6).toUpperCase(),
    status:x.status==="active"?"Valid":x.status==="revoked"?"Revoked":"Expired",
  })));
  return {
    student:await enrichStudent(ctx.profile),
    items:(items.data??[]).map((x:any)=>{
      const mediaItem=mediaMap.get(x.media_object_id);
      return {
        id:x.id,title:x.title,description:x.description??"",
        courseId:courseId(courseById.get(x.course_id)?.slug??""),
        itemType:x.item_type,externalUrl:x.external_url??"",
        fileName:mediaItem?.original_filename??"",mediaObjectId:x.media_object_id??null,
        consentToShowcase:["pending","approved"].includes(x.consent_status),
        adminShowcaseStatus:x.consent_status==="approved"?"Approved":x.consent_status==="pending"?"Pending Review":x.consent_status==="rejected"?"Rejected":"Private",
      };
    }),
    certificates:mappedCertificates,
    usedBytes,quotaBytes:250*1024*1024,
  };
}
async function studentDiary(ctx: Ctx) {
  const {data,error}=await admin.from("daily_diary_entries").select("*").eq("student_id",ctx.user.id).order("instructional_date",{ascending:false}).limit(60);
  if(error) throw error;
  const ids=(data??[]).map((x:any)=>x.media_object_id).filter(Boolean);
  const media=ids.length?await admin.from("media_objects").select("id,original_filename,file_size_bytes").eq("owner_id",ctx.user.id).eq("processing_status","ready").in("id",ids):{data:[]};
  const mediaMap=new Map((media.data??[]).map((x:any)=>[x.id,x]));
  const statusMap:Record<string,string>={submitted:"Submitted",pending:"Pending Review",approved:"Approved",needs_revision:"Needs Revision",rejected:"Needs Revision"};
  return {
    pkt:pktParts(),
    submissions:(data??[]).map((x:any)=>{
      const file=mediaMap.get(x.media_object_id);
      return {
        id:x.id,dateStr:x.instructional_date,summary:x.summary??"",
        fileName:file?.original_filename??"Diary image",sizeBytes:Number(file?.file_size_bytes??0),
        mediaObjectId:x.media_object_id??null,reviewStatus:statusMap[x.status]??x.status,
        moderationNote:x.moderation_note??"",submittedAt:x.submitted_at,
      };
    }),
  };
}
async function studentLearning(ctx: Ctx) {
  const [enroll,courses,modules,syllabus,sources,lectures,announcements]=await Promise.all([
    admin.from("student_enrollments").select("course_id,module_id").eq("student_id",ctx.user.id).eq("status","active"),
    admin.from("courses").select("*").eq("is_active",true).order("sort_order"),
    admin.from("course_modules").select("*").eq("is_active",true).order("sort_order"),
    admin.from("syllabus_items").select("*").eq("status","published").order("sort_order"),
    admin.from("source_resources").select("*").eq("status","published").or(`batch_id.is.null,batch_id.eq.${ctx.profile.assigned_batch_id}`).order("created_at",{ascending:false}),
    admin.from("lectures").select("*").eq("batch_id",ctx.profile.assigned_batch_id).eq("status","published").order("instructional_date",{ascending:false}),
    admin.from("announcements").select("*").eq("status","published").eq("audience","students").or(`batch_id.is.null,batch_id.eq.${ctx.profile.assigned_batch_id}`).order("created_at",{ascending:false}),
  ]);
  const enrolledIds=new Set((enroll.data??[]).map((x:any)=>x.course_id));
  const courseById=new Map((courses.data??[]).map((x:any)=>[x.id,x]));
  const moduleById=new Map((modules.data??[]).map((x:any)=>[x.id,x]));
  const courseCards=(courses.data??[]).map((x:any)=>({
    number:x.sort_order,id:courseId(x.slug),title:x.name_en,titleUr:x.name_ur,
    shortDesc:x.metadata?.shortDesc??x.description_en??"",
    overview:x.metadata?.overview??x.description_en??"",
    icon:x.metadata?.icon??"computer",
    submodules:(modules.data??[]).filter((m:any)=>m.course_id===x.id).map((m:any)=>m.name_en),
    syllabusTopics:Array.isArray(x.metadata?.syllabusTopics)?x.metadata.syllabusTopics:[],
  }));
  const batchName=async(id:string|null)=>{if(!id)return "ALL";const {data}=await admin.from("batches").select("sort_order").eq("id",id).maybeSingle();return data?uiBatchId(data.sort_order):"ALL";};
  return {
    student:await enrichStudent(ctx.profile),
    courses:courseCards.filter((x:any)=>enrolledIds.has((courses.data??[]).find((raw:any)=>courseId(raw.slug)===x.id)?.id)),
    allCourses:courseCards,
    syllabusItems:(syllabus.data??[]).filter((x:any)=>enrolledIds.has(x.course_id)).map((x:any)=>({
      id:x.id,courseId:courseId(courseById.get(x.course_id)?.slug??""),submodule:moduleById.get(x.module_id)?.name_en??"",
      title:x.title_en,titleUr:x.title_ur,description:x.description_en??"",sortOrder:x.sort_order,
      published:x.status==="published",
    })),
    sources:await Promise.all((sources.data??[]).filter((x:any)=>!x.course_id||enrolledIds.has(x.course_id)).map(async(x:any)=>{
      const {data:m}=x.media_object_id?await admin.from("media_objects").select("original_filename").eq("id",x.media_object_id).eq("processing_status","ready").maybeSingle():{data:null};
      return {
        id:x.id,title:x.title_en,titleUr:x.title_ur,description:x.description_en??"",
        resourceType:x.resource_type,courseId:courseId(courseById.get(x.course_id)?.slug??""),
        submodule:moduleById.get(x.module_id)?.name_en??"",batchId:await batchName(x.batch_id),
        externalUrl:x.external_url??"",fileName:m?.original_filename??"",
        mediaObjectId:x.media_object_id??null,createdAt:x.created_at,
      };
    })),
    lectures:(lectures.data??[]).map((x:any)=>({
      id:x.id,title:x.title_en,titleUr:x.title_ur,summary:x.body_en??"",
      externalVideoUrl:x.external_video_url??"",dateStr:x.instructional_date,
      courseId:courseId(courseById.get(x.course_id)?.slug??""),submodule:moduleById.get(x.module_id)?.name_en??"",
    })),
    announcements:await Promise.all((announcements.data??[]).map(async(x:any)=>({id:x.id,title:x.title_en,body:x.body_en,pinned:Boolean(x.is_pinned),createdAt:x.created_at,batchId:await batchName(x.batch_id)}))),
  };
}
async function getTypingEligibility(ctx: Ctx) {
  const batch=await getBatch(ctx);
  if(!batch) throw new Error("Student has no assigned batch.");
  const now=pktParts();
  const [holidays,sessions,completedCount]=await Promise.all([
    admin.from("academy_holidays").select("holiday_date").eq("is_active",true),
    admin.from("typing_sessions").select("*").eq("student_id",ctx.user.id).order("instructional_date",{ascending:false}).limit(80),
    admin.from("typing_sessions").select("id",{count:"exact",head:true}).eq("student_id",ctx.user.id).eq("status","completed").gte("active_seconds",720).lte("disconnect_count",2).lte("disconnect_total_seconds",30),
  ]);
  const holidayDates=(holidays.data??[]).map((h:any)=>h.holiday_date);
  const completedTotal=completedCount.count??0;
  const todaySession=(sessions.data??[]).find((s:any)=>s.instructional_date===now.dateStr)??null;
  const language=completedTotal%2===0?"en":"ur";
  const weekend=now.weekday===0||now.weekday===6;
  const holiday=holidayDates.includes(now.dateStr);
  const slotStart=minutes(batch.start_time);
  const slotEnd=slotStart+20;
  const nowSec=now.minutesOfDay*60+now.seconds;
  const remaining=Math.max(0,slotEnd*60-nowSec);
  let status="ACTIVE_ELIGIBLE",reason="Typing window open. Complete at least 12 active minutes.",canStart=true;
  if(todaySession?.status==="completed"){status="COMPLETED_TODAY";reason="Today's typing session is already completed.";canStart=false;}
  else if(weekend||holiday){status="LOCKED_HOLIDAY";reason="Academy is closed today (Saturday/Sunday or declared holiday).";canStart=false;}
  else if(nowSec<slotStart*60){status="LOCKED_NOT_OPEN";reason=`Typing slot opens at ${batch.start_time.slice(0,5)} PKT.`;canStart=false;}
  else if(nowSec>=slotEnd*60){status="LOCKED_WINDOW_CLOSED";reason="Today's 20-minute typing slot has ended.";canStart=false;}
  else if(remaining<720){status="LOCKED_LATE_ARRIVAL";reason="Less than 12 minutes remain. Today's typing session is locked.";canStart=false;}
  else if(todaySession?.status==="in_progress"){status="ACTIVE_ELIGIBLE";reason="An active typing session is in progress and can be resumed.";canStart=true;}
  return {
    pkt:now,
    eligibility:{status,language,remainingSlotSeconds:remaining,requiredActiveSeconds:720,canStartActiveSession:canStart,reason},
    batch,
    sessions:sessions.data??[],
    completedTodayTyping:todaySession?.status==="completed"?{
      id:todaySession.id,dateStr:todaySession.instructional_date,language:todaySession.language,
      activeSeconds:todaySession.active_seconds,wpm:Number(todaySession.official_wpm??0),
      accuracyPct:Number(todaySession.official_accuracy??0),disconnectCount:todaySession.disconnect_count,
      disconnectTotalSeconds:todaySession.disconnect_total_seconds,
      qualified:Number(todaySession.active_seconds??0)>=720&&Number(todaySession.disconnect_count??0)<=2&&Number(todaySession.disconnect_total_seconds??0)<=30,
    }:null,
    activeSession:todaySession?.status==="in_progress"?{...todaySession,nonce:await typingNonce(todaySession.id,ctx.user.id)}:null,
  };
}
async function studentTypingPractice(ctx: Ctx) {
  const eligibility=await getTypingEligibility(ctx);
  const history=(eligibility.sessions??[]).map((s:any)=>({
    id:s.id,dateStr:s.instructional_date,language:s.language,activeSeconds:s.active_seconds??0,
    wpm:Number(s.official_wpm??0),accuracyPct:Number(s.official_accuracy??0),
    disconnectCount:s.disconnect_count??0,disconnectTotalSeconds:s.disconnect_total_seconds??0,
    qualified:s.status==="completed"&&Number(s.active_seconds??0)>=720&&Number(s.disconnect_count??0)<=2&&Number(s.disconnect_total_seconds??0)<=30,
  }));
  let activeSession=null;
  if(eligibility.activeSession) {
    const {data:batches}=await admin.from("typing_telemetry_batches").select("sequence_no,payload").eq("typing_session_id",eligibility.activeSession.id).order("sequence_no");
    activeSession={
      id:eligibility.activeSession.id,nonce:eligibility.activeSession.nonce,
      nextSequence:Number(batches?.[batches.length-1]?.sequence_no??0)+1,
      typedText:(batches??[]).filter((b:any)=>b.payload?.eventType==="heartbeat").map((b:any)=>String(b.payload?.typedDelta??"")).join(""),
    };
  }
  return {pkt:eligibility.pkt,eligibility:eligibility.eligibility,passage:eligibility.eligibility.language==="en"?englishPassage:urduPassage,completedTodayTyping:eligibility.completedTodayTyping,activeSession,history};
}
async function studentDailyTest(ctx: Ctx) {
  const batch=await getBatch(ctx);
  if(!batch) throw new Error("Student has no assigned batch.");
  const now=pktParts();
  const {data:tests,error:testError}=await admin.from("daily_tests").select("*").eq("batch_id",batch.id).eq("scheduled_for_date",now.dateStr).in("status",["scheduled","active","closed"]).order("created_at",{ascending:false}).limit(1);
  if(testError) throw testError;
  const test=tests?.[0];
  if(!test) return {pkt:now,keysReleased:false,test:null,activeSession:null,attempt:null};
  const {data:sourceLecture}=test.lecture_id?await admin.from("lectures").select("instructional_date").eq("id",test.lecture_id).maybeSingle():{data:null};
  const {data:attempt,error:attemptError}=await admin.from("daily_test_attempts").select("*").eq("daily_test_id",test.id).eq("student_id",ctx.user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(attemptError) throw attemptError;
  const keysReleased=new Date(test.answer_release_at).getTime()<=Date.now();
  let questions:any[]=[];
  const canShowQuestions=Boolean(attempt)||keysReleased;
  if(canShowQuestions) {
    const {data:questionRows,error:qError}=await admin.from("daily_test_questions").select("*").eq("daily_test_id",test.id).order("question_number");
    if(qError) throw qError;
    for(const q of questionRows??[]) {
      const {data:opts}=await admin.from("daily_test_options").select("id,option_text_en,option_text_ur,sort_order").eq("question_id",q.id).order("sort_order");
      const optionRows=opts??[];
      let correctIndex:number|undefined;
      let explanation="";
      if(keysReleased) {
        const {data:key}=await admin.from("daily_test_answer_keys").select("correct_option_id,explanation_en").eq("question_id",q.id).maybeSingle();
        correctIndex=optionRows.findIndex((o:any)=>o.id===key?.correct_option_id);
        explanation=key?.explanation_en??"";
      }
      questions.push({id:q.id,prompt:q.prompt_en,options:optionRows.map((o:any)=>o.option_text_en),...(keysReleased?{correctIndex,explanation}:{}),questionNumber:q.question_number});
    }
  }
  let activeSession=null;
  let finalAttempt=null;
  if(attempt?.status==="in_progress") {
    const deadline=new Date(attempt.hard_deadline).getTime();
    if(Date.now()>deadline+5000) {
      await admin.from("daily_test_attempts").update({status:"expired",submitted_at:new Date().toISOString(),rank_eligible:false,integrity_flags:{...(attempt.integrity_flags??{}),expiredByServer:true}}).eq("id",attempt.id);
      finalAttempt={...attempt,status:"expired",score_percent:0,correct_count:0};
    } else {
      const {data:lastEvent}=await admin.from("daily_test_telemetry").select("sequence_no").eq("attempt_id",attempt.id).order("sequence_no",{ascending:false}).limit(1).maybeSingle();
      activeSession={
        id:attempt.id,startedAt:attempt.started_at,hardDeadline:attempt.hard_deadline,
        remainingSeconds:Math.max(0,Math.floor((deadline-Date.now())/1000)),
        questionOrder:Array.isArray(attempt.integrity_flags?.questionOrder)?attempt.integrity_flags.questionOrder:questions.map((_:any,i:number)=>i),
        nextSequence:Number(lastEvent?.sequence_no??0)+1,
      };
    }
  } else if(attempt) finalAttempt=attempt;
  let mappedAttempt=null;
  if(finalAttempt) {
    const {data:events}=await admin.from("daily_test_telemetry").select("event_type,duration_seconds").eq("attempt_id",finalAttempt.id);
    const tabAway=(events??[]).filter((x:any)=>x.event_type==="tab_away").length;
    const disconnects=(events??[]).filter((x:any)=>x.event_type==="disconnect");
    const {data:responses}=await admin.from("daily_test_responses").select("question_id,selected_option_id").eq("attempt_id",finalAttempt.id);
    const answerIndexes:number[]=[];
    for(const q of questions) {
      const response=(responses??[]).find((r:any)=>r.question_id===q.id);
      const {data:opts}=await admin.from("daily_test_options").select("id").eq("question_id",q.id).order("sort_order");
      answerIndexes.push((opts??[]).findIndex((o:any)=>o.id===response?.selected_option_id));
    }
    const flags=finalAttempt.integrity_flags??{};
    mappedAttempt={
      id:finalAttempt.id,scorePct:Number(finalAttempt.score_percent??0),correctCount:Number(finalAttempt.correct_count??0),
      totalQuestions:Number(finalAttempt.total_questions??test.question_count),submittedAt:finalAttempt.submitted_at,
      tabAwayCount:tabAway,disconnectCount:disconnects.length,
      integrityFlags:[...(disconnects.length>2?["disconnect-limit"]:[]),...(disconnects.reduce((n:number,x:any)=>n+Number(x.duration_seconds??0),0)>30?["disconnect-duration"]:[]),...(finalAttempt.status==="expired"?["server-time-expired"]:[])],
      rankEligible:Boolean(finalAttempt.rank_eligible),answers:answerIndexes,keysReleased,
    };
  }
  return {
    pkt:now,keysReleased,
    test:{
      id:test.id,title:test.title_en??"Daily Lecture Test",dateStr:test.scheduled_for_date,
      lectureSourceDate:sourceLecture?.instructional_date??test.scheduled_for_date,questionCount:test.question_count,
      questions,
    },
    activeSession,attempt:mappedAttempt,
  };
}
async function adminAssessments(ctx: Ctx) {
  const {data:allTests,error}=await admin.from("daily_tests").select("*").order("scheduled_for_date",{ascending:false}).limit(100);
  if(error) throw error;
  const tests=(allTests??[]).filter((t:any)=>batchAllowed(ctx,t.batch_id));
  const ids=tests.map((t:any)=>t.id);
  const [attemptsRes,rankRes]=await Promise.all([
    ids.length?admin.from("daily_test_attempts").select("*").in("daily_test_id",ids).order("created_at",{ascending:false}):Promise.resolve({data:[]}),
    admin.from("ranking_snapshots").select("*").order("computed_at",{ascending:false}).limit(200),
  ]);
  const mappedTests=[];
  for(const t of tests) {
    const {data:b}=await admin.from("batches").select("sort_order").eq("id",t.batch_id).maybeSingle();
    const {data:course}=t.course_id?await admin.from("courses").select("slug").eq("id",t.course_id).maybeSingle():{data:null};
    const {data:lecture}=t.lecture_id?await admin.from("lectures").select("instructional_date,title_en").eq("id",t.lecture_id).maybeSingle():{data:null};
    const {data:qs}=await admin.from("daily_test_questions").select("id,question_number,prompt_en").eq("daily_test_id",t.id).order("question_number");
    mappedTests.push({id:t.id,batchId:b?uiBatchId(b.sort_order):"",courseId:course?courseId(course.slug):"",dateStr:t.scheduled_for_date,lectureSourceDate:lecture?.instructional_date??"",title:t.title_en,questionCount:t.question_count,questions:qs??[],status:t.status});
  }
  const mappedAttempts=[];
  for(const a of attemptsRes.data??[]) {
    const {data:p}=await admin.from("profiles").select("full_name,student_code,assigned_batch_id").eq("id",a.student_id).maybeSingle();
    const {data:b}=p?.assigned_batch_id?await admin.from("batches").select("sort_order").eq("id",p.assigned_batch_id).maybeSingle():{data:null};
    const {data:events}=await admin.from("daily_test_telemetry").select("event_type,duration_seconds").eq("attempt_id",a.id);
    const disconnects=(events??[]).filter((x:any)=>x.event_type==="disconnect");
    const flags:string[]=[];
    if(disconnects.length>2)flags.push("disconnect-limit");
    if(disconnects.reduce((n:number,x:any)=>n+Number(x.duration_seconds??0),0)>30)flags.push("disconnect-duration");
    if((events??[]).some((x:any)=>x.event_type==="tab_away"))flags.push("tab-away");
    mappedAttempts.push({id:a.id,studentName:p?.full_name??"",rollNo:p?.student_code??"",batchId:b?uiBatchId(b.sort_order):"",scorePct:Number(a.score_percent??0),correctCount:a.correct_count??0,totalQuestions:a.total_questions??0,tabAwayCount:(events??[]).filter((x:any)=>x.event_type==="tab_away").length,disconnectCount:disconnects.length,integrityFlags:flags,rankEligible:Boolean(a.rank_eligible)});
  }
  const latestByStudent=new Map<string,any>();
  for(const row of rankRes.data??[]) if(!latestByStudent.has(row.student_id))latestByStudent.set(row.student_id,row);
  const leaderboard=[];
  for(const [studentId,row] of latestByStudent) {
    if(ctx.profile.role==="batch_admin"&&row.batch_id!==ctx.profile.assigned_batch_id)continue;
    const {data:p}=await admin.from("profiles").select("full_name").eq("id",studentId).maybeSingle();
    const {data:b}=await admin.from("batches").select("sort_order").eq("id",row.batch_id).maybeSingle();
    leaderboard.push({studentId,fullName:p?.full_name??"",batchId:b?uiBatchId(b.sort_order):"",compositeScore:Number(row.composite_score??0),masteryBadge:"None"});
  }
  leaderboard.sort((a:any,b:any)=>b.compositeScore-a.compositeScore);
  leaderboard.forEach((x:any,i:number)=>x.rank=i+1);
  return {tests:mappedTests,attempts:mappedAttempts,leaderboard};
}
async function createDailyTest(ctx: Ctx, body: any) {
  const batch=await batchFromUi(String(body.batchId??""));
  if(!batch||!batchAllowed(ctx,batch.id)) throw new Error("Selected batch is unavailable for your admin scope.");
  const questions=Array.isArray(body.questions)?body.questions:[];
  if(questions.length<20||questions.length>40) throw new Error("Daily Lecture Tests require between 20 and 40 MCQs.");
  if(questions.some((q:any)=>!String(q.prompt??"").trim()||!Array.isArray(q.options)||q.options.filter((x:any)=>String(x).trim()).length<2||!Number.isInteger(Number(q.correctIndex))||Number(q.correctIndex)<0||Number(q.correctIndex)>=q.options.filter((x:any)=>String(x).trim()).length)) {
    throw new Error("Every question needs a prompt, at least two options, and a valid correct answer.");
  }
  const course=await courseFromUi(String(body.courseId??""));
  if(!course) throw new Error("Select a valid course.");
  const now=pktParts();
  const date=now.dateStr;
  const {data:lecture}=await admin.from("lectures").select("id,instructional_date").eq("batch_id",batch.id).eq("course_id",course.id).lt("instructional_date",date).eq("status","published").order("instructional_date",{ascending:false}).limit(1).maybeSingle();
  if(!lecture) throw new Error("Publish the previous instructional day's lecture for this batch and course before creating its daily test.");
  const startMin=minutes(batch.start_time)+45;
  const endMin=startMin+25;
  const toIso=(m:number)=>new Date(`${date}T${String(Math.floor(m/60)).padStart(2,"0")}:${String(m%60).padStart(2,"0")}:00+05:00`).toISOString();
  const releaseAt=new Date(`${date}T19:00:00+05:00`).toISOString();
  const nowSec=now.minutesOfDay*60+now.seconds;
  const status=nowSec<startMin*60?"scheduled":nowSec<endMin*60?"active":"closed";
  const {data:test,error}=await admin.from("daily_tests").insert({
    batch_id:batch.id,course_id:course.id,lecture_id:lecture.id,scheduled_for_date:date,
    window_start_at:toIso(startMin),window_end_at:toIso(endMin),duration_minutes:25,
    question_count:questions.length,status,answer_release_at:releaseAt,
    title_en:String(body.title??"Daily Lecture Test").trim(),title_ur:String(body.titleUr??"روزانہ لیکچر ٹیسٹ"),
    created_by:ctx.user.id,
  }).select("*").single();
  if(error) throw error;
  try {
    for(let i=0;i<questions.length;i++) {
      const q=questions[i];
      const {data:question,error:qError}=await admin.from("daily_test_questions").insert({
        daily_test_id:test.id,question_number:i+1,prompt_en:String(q.prompt).trim(),prompt_ur:"",points:1,
      }).select("id").single();
      if(qError) throw qError;
      const options=q.options.filter((x:any)=>String(x).trim()).map((x:any)=>String(x).trim());
      const optionRows=options.map((text:string,j:number)=>({question_id:question.id,option_key:String.fromCharCode(65+j),option_text_en:text,option_text_ur:"",sort_order:j+1}));
      const {data:createdOptions,error:optionError}=await admin.from("daily_test_options").insert(optionRows).select("id,sort_order");
      if(optionError) throw optionError;
      const correct=createdOptions.find((o:any)=>o.sort_order===Number(q.correctIndex)+1);
      const {error:keyError}=await admin.from("daily_test_answer_keys").insert({question_id:question.id,correct_option_id:correct.id,updated_by:ctx.user.id});
      if(keyError) throw keyError;
    }
  } catch(error) {
    await admin.from("daily_tests").delete().eq("id",test.id);
    throw error;
  }
  await logAudit(ctx,"daily_test.created","daily_tests",test.id,batch.id,null,{date,questionCount:questions.length,answerReleaseAt:releaseAt});
  return {testId:test.id,dateStr:date,questionCount:questions.length,answerReleaseAt:releaseAt};
}
async function adminDashboard(ctx: Ctx) {
  const today=pktParts();
  const scopeId=ctx.profile.role==="super_admin"?null:ctx.profile.assigned_batch_id;
  let profilesQ=admin.from("profiles").select("id,assigned_batch_id,account_status").eq("role","student");
  if(scopeId) profilesQ=profilesQ.eq("assigned_batch_id",scopeId);
  const [profilesRes,attendanceRes,inquiriesRes,testsRes,diariesRes,holidaysRes,auditRes,batchesRes,settingsRes]=await Promise.all([
    profilesQ,
    admin.from("attendance_records").select("status,batch_id,student_id").eq("instructional_date",today.dateStr),
    admin.from("inquiries").select("id,status,preferred_batch_id").eq("status","new"),
    admin.from("daily_tests").select("id,status,batch_id").eq("scheduled_for_date",today.dateStr),
    admin.from("daily_diary_entries").select("id,student_id").eq("instructional_date",today.dateStr),
    admin.from("academy_holidays").select("holiday_date").eq("is_active",true).gte("holiday_date",today.dateStr).order("holiday_date"),
    admin.from("admin_audit_logs").select("*").order("server_timestamp",{ascending:false}).limit(30),
    admin.from("batches").select("*").order("sort_order"),
    admin.from("academy_settings").select("setting_value").eq("setting_key","schedule_mode").maybeSingle(),
  ]);
  const students=profilesRes.data??[];
  const studentIds=students.map((x:any)=>x.id);
  const batchRows=(batchesRes.data??[]).filter((b:any)=>!scopeId||b.id===scopeId);
  const attendance=(attendanceRes.data??[]).filter((x:any)=>!scopeId||x.batch_id===scopeId);
  const inquiries=(inquiriesRes.data??[]).filter((x:any)=>!scopeId||x.preferred_batch_id===scopeId);
  const tests=(testsRes.data??[]).filter((x:any)=>!scopeId||x.batch_id===scopeId);
  const diaries=(diariesRes.data??[]).filter((x:any)=>studentIds.includes(x.student_id));
  const eligible=attendance.filter((x:any)=>["present","late","absent"].includes(x.status));
  const present=eligible.filter((x:any)=>["present","late"].includes(x.status)).length;
  const planRows=studentIds.length?await admin.from("fee_plans").select("id,student_id").in("student_id",studentIds):{data:[]};
  const planIds=(planRows.data??[]).map((x:any)=>x.id);
  const installments=planIds.length?await admin.from("fee_installments").select("fee_plan_id,amount_due,due_date,status").in("fee_plan_id",planIds).lt("due_date",today.dateStr).in("status",["pending","partial","overdue"]):{data:[]};
  const planStudent=new Map((planRows.data??[]).map((x:any)=>[x.id,x.student_id]));
  const overdueAmount=(installments.data??[]).reduce((n:number,x:any)=>n+Number(x.amount_due??0),0);
  const overdueStudents=new Set((installments.data??[]).map((x:any)=>planStudent.get(x.fee_plan_id)).filter(Boolean));
  const holidaySet=new Set((holidaysRes.data??[]).map((x:any)=>x.holiday_date));
  const isWeekend=today.weekday===0||today.weekday===6;
  const fmtTime=(value:number)=>{
    const h=Math.floor(value/60),m=value%60;
    return `${h%12||12}:${String(m).padStart(2,"0")} ${h>=12?"PM":"AM"}`;
  };
  const batchCards=batchRows.map((b:any)=>{
    const start=minutes(b.start_time),end=minutes(b.end_time);
    let currentBlock="upcoming";
    if(isWeekend) currentBlock="weekend_off";
    else if(holidaySet.has(today.dateStr)) currentBlock="holiday";
    else if(today.minutesOfDay<start) currentBlock="upcoming";
    else if(today.minutesOfDay>=end) currentBlock="completed";
    else if(today.minutesOfDay<start+20) currentBlock="typing_practice";
    else if(today.minutesOfDay<start+45) currentBlock=b.sort_order===4?"maghrib_prayer":"revision";
    else if(today.minutesOfDay<start+70) currentBlock="daily_test";
    else if(today.minutesOfDay<start+105) currentBlock="live_lecture";
    else currentBlock="daily_diary";
    const gender=b.group_label==="girls"?"Girls":"Boys";
    const active=b.is_active&&["typing_practice","revision","maghrib_prayer","daily_test","live_lecture","daily_diary"].includes(currentBlock);
    return {
      id:uiBatchId(b.sort_order),code:`B${b.sort_order}`,label:`Batch ${b.sort_order} — ${gender}`,gender,
      startMin:start,endMin:end,timeRangeLabel:`${fmtTime(start)}–${fmtTime(end)}`,
      block2Type:b.sort_order===4?"MAGHRIB":"REVISION",
      block2Label:b.sort_order===4?"2. Maghrib Prayer":"2. Revision",
      enrolledCount:students.filter((x:any)=>x.assigned_batch_id===b.id).length,
      isBatchActive:active,currentBlock,
    };
  });
  const auditLogs=[];
  for(const item of (auditRes.data??[]).filter((x:any)=>!scopeId||x.batch_id===scopeId).slice(0,12)) {
    const [actor,batch]=await Promise.all([
      item.actor_id?admin.from("profiles").select("full_name").eq("id",item.actor_id).maybeSingle():{data:null},
      item.batch_id?admin.from("batches").select("sort_order").eq("id",item.batch_id).maybeSingle():{data:null},
    ]);
    auditLogs.push({
      id:item.id,timestampPkt:new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Karachi",dateStyle:"short",timeStyle:"short"}).format(new Date(item.server_timestamp)),
      actorName:actor.data?.full_name??"System",batchScope:batch.data?uiBatchId(batch.data.sort_order):"All",
      action:item.action_type,details:`${item.entity_table??""} ${item.entity_id??""} ${item.reason??""}`.trim(),
    });
  }
  return {
    pkt:today,scheduleMode:settingsRes.data?.setting_value?.mode??"live_pkt",
    scope:scopeId?uiBatchId(batchRows[0]?.sort_order??1):"All Batches",
    kpis:{
      activeStudents:students.filter((x:any)=>x.account_status==="active").length,
      inactiveStudents:students.filter((x:any)=>x.account_status!=="active").length,
      attendancePct:eligible.length?Number(((present/eligible.length)*100).toFixed(1)):0,
      testsCount:tests.length,diariesCount:diaries.length,
      overdueAmountPkr:overdueAmount,overdueAccounts:overdueStudents.size,newInquiriesCount:inquiries.length,
    },
    batches:batchCards,auditLogs,holidays:(holidaysRes.data??[]).map((x:any)=>x.holiday_date),
  };
}
async function adminStudents(ctx: Ctx, url: URL) {
  const profiles=await getStudentRows(ctx,{batchId:url.searchParams.get("batchId")??"",search:url.searchParams.get("search")??""});
  const students=await Promise.all(profiles.map(enrichStudent));
  let batchAdminsQ=admin.from("profiles").select("*").eq("role","batch_admin");
  if(ctx.profile.role==="batch_admin") batchAdminsQ=batchAdminsQ.eq("assigned_batch_id",ctx.profile.assigned_batch_id);
  const [batchAdmins,inquiries,audit]=await Promise.all([
    batchAdminsQ,admin.from("inquiries").select("*").order("created_at",{ascending:false}).limit(100),
    admin.from("admin_audit_logs").select("*").order("server_timestamp",{ascending:false}).limit(100),
  ]);
  const scopedInquiries=(inquiries.data??[]).filter((i:any)=>ctx.profile.role==="super_admin"||i.preferred_batch_id===ctx.profile.assigned_batch_id);
  const mappedInquiries=[];
  for(const i of scopedInquiries) {
    const [batch,course,module]=await Promise.all([
      i.preferred_batch_id?admin.from("batches").select("sort_order").eq("id",i.preferred_batch_id).maybeSingle():Promise.resolve({data:null}),
      i.course_id?admin.from("courses").select("slug").eq("id",i.course_id).maybeSingle():Promise.resolve({data:null}),
      i.module_id?admin.from("course_modules").select("name_en").eq("id",i.module_id).maybeSingle():Promise.resolve({data:null}),
    ]);
    const statusMap:Record<string,string>={new:"New",contacted:"Contacted",converted:"Converted",closed:"Closed",spam:"Spam"};
    mappedInquiries.push({id:i.id,fullName:i.full_name,phone:i.phone,preferredBatch:batch.data?uiBatchId(batch.data.sort_order):"BATCH_1",courseInterest:course.data?courseId(course.data.slug):"",msOfficeModule:module.data?.name_en??undefined,message:i.message??"",status:statusMap[i.status]??"New",internalNotes:i.internal_notes??"",createdAt:i.created_at});
  }
  const mappedAdmins=[];
  for(const p of batchAdmins.data??[]) {
    const [authUser,batch]=await Promise.all([
      admin.auth.admin.getUserById(p.id),
      p.assigned_batch_id?admin.from("batches").select("sort_order").eq("id",p.assigned_batch_id).maybeSingle():Promise.resolve({data:null}),
    ]);
    const email=authUser.data?.user?.email??"";
    mappedAdmins.push({id:p.id,username:email.split("@")[0],fullName:p.full_name,email,batchScope:batch.data?uiBatchId(batch.data.sort_order):null,status:p.account_status});
  }
  const mappedAudit=[];
  for(const a of (audit.data??[]).filter((x:any)=>ctx.profile.role==="super_admin"||x.batch_id===ctx.profile.assigned_batch_id)) {
    const [actor,batch]=await Promise.all([
      a.actor_id?admin.from("profiles").select("full_name").eq("id",a.actor_id).maybeSingle():Promise.resolve({data:null}),
      a.batch_id?admin.from("batches").select("sort_order").eq("id",a.batch_id).maybeSingle():Promise.resolve({data:null}),
    ]);
    mappedAudit.push({
      id:a.id,timestampPkt:new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Karachi",dateStyle:"short",timeStyle:"short"}).format(new Date(a.server_timestamp)),
      actorName:actor.data?.full_name??"System",actorRole:a.actor_role,batchScope:batch.data?uiBatchId(batch.data.sort_order):"All",
      action:a.action_type,details:`${a.entity_table??""} ${a.entity_id??""} ${a.reason??""}`.trim(),
    });
  }
  return {students,batchAdmins:mappedAdmins,inquiries:mappedInquiries,auditLogs:mappedAudit};
}
async function adminAttendance(ctx: Ctx, url: URL) {
  const batchArg=url.searchParams.get("batchId")??(ctx.profile.role==="batch_admin"?"BATCH_1":"BATCH_1");
  const batch=await batchFromUi(batchArg);
  if(!batch||!batchAllowed(ctx,batch.id)) return fail("You cannot access this batch.",403);
  const dateStr=url.searchParams.get("dateStr")??url.searchParams.get("date")??pktParts().dateStr;
  const [profiles,entries,holidays]=await Promise.all([
    admin.from("profiles").select("*").eq("role","student").eq("assigned_batch_id",batch.id).order("full_name"),
    admin.from("attendance_records").select("*").eq("batch_id",batch.id).eq("instructional_date",dateStr),
    admin.from("academy_holidays").select("holiday_date").eq("is_active",true).order("holiday_date"),
  ]);
  const statusMap:Record<string,string>={present:"Present",late:"Late",absent:"Absent",leave:"Approved Leave"};
  const students=await Promise.all((profiles.data??[]).map(enrichStudent));
  const mappedEntries=[];
  for(const r of entries.data??[]) {
    const {data:markedBy}=r.marked_by?await admin.from("profiles").select("full_name").eq("id",r.marked_by).maybeSingle():{data:null};
    mappedEntries.push({
      id:r.id,dateStr:r.instructional_date,batchId:batchArg,studentId:r.student_id,
      status:statusMap[r.status]??r.status,lateMinutes:Number(r.late_minutes??0),
      checkInPkt:r.clock_in_at?new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Karachi",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(r.clock_in_at)):"",
      checkOutPkt:r.clock_out_at?new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Karachi",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(r.clock_out_at)):"",
      adminNote:r.admin_note??"",markedBy:markedBy?.full_name??"",updatedAt:r.updated_at,
    });
  }
  return {dateStr,batchId:batchArg,students,entries:mappedEntries,holidays:(holidays.data??[]).map((h:any)=>h.holiday_date)};
}
async function attendanceScores(studentId:string,periodStart?:string,periodEnd?:string) {
  let q=admin.from("attendance_records").select("status,late_minutes").eq("student_id",studentId);
  if(periodStart) q=q.gte("instructional_date",periodStart);
  if(periodEnd) q=q.lte("instructional_date",periodEnd);
  const {data:rows}=await q;
  const records=rows??[];
  const eligible=records.filter((r:any)=>["present","late","absent"].includes(r.status));
  const attended=eligible.filter((r:any)=>["present","late"].includes(r.status)).length;
  const onTime=eligible.filter((r:any)=>r.status==="present").length;
  const attendanceScore=eligible.length?Number((attended/eligible.length*100).toFixed(2)):0;
  const punctualityScore=attended?Number((onTime/attended*100).toFixed(2)):0;
  return {attendanceScore,punctualityScore};
}
async function recalculateAttendanceSnapshots(studentId:string,batchId:string,changedDate:string) {
  const {data:snapshots}=await admin.from("ranking_snapshots").select("*").eq("student_id",studentId).lte("period_start",changedDate).gte("period_end",changedDate);
  for(const row of snapshots??[]) {
    const {attendanceScore,punctualityScore}=await attendanceScores(studentId,row.period_start,row.period_end);
    const typing=Number(row.typing_score??0),tests=Number(row.tests_score??0),diary=Number(row.diary_score??0);
    const composite=Number((typing*0.35+tests*0.30+diary*0.10+attendanceScore*0.15+punctualityScore*0.10).toFixed(2));
    await admin.from("ranking_snapshots").update({attendance_score:attendanceScore,punctuality_score:punctualityScore,composite_score:composite,computed_at:new Date().toISOString()}).eq("id",row.id);
  }
}
async function attendancePreview(entry:any,newStatus:string,newLateMinutes:number) {
  const {data:profile}=await admin.from("profiles").select("full_name,assigned_batch_id").eq("id",entry.student_id).maybeSingle();
  const {data:snapshot}=await admin.from("ranking_snapshots").select("*").eq("student_id",entry.student_id).lte("period_start",entry.instructional_date).gte("period_end",entry.instructional_date).order("computed_at",{ascending:false}).limit(1).maybeSingle();
  const {data:records}=await admin.from("attendance_records").select("id,status,late_minutes").eq("student_id",entry.student_id).gte("instructional_date",snapshot?.period_start??entry.instructional_date).lte("instructional_date",snapshot?.period_end??entry.instructional_date);
  const current=records??[];
  const beforeScores=await attendanceScores(entry.student_id,snapshot?.period_start??entry.instructional_date,snapshot?.period_end??entry.instructional_date);
  const beforeEligible=current.filter((r:any)=>["present","late","absent"].includes(r.status));
  const beforeAttended=beforeEligible.filter((r:any)=>["present","late"].includes(r.status)).length;
  const beforeOnTime=beforeEligible.filter((r:any)=>r.status==="present").length;
  const afterRows=current.filter((r:any)=>r.id!==entry.id);
  const afterStatus=({Present:"present",Late:"late",Absent:"absent","Approved Leave":"leave"} as Record<string,string>)[newStatus]??newStatus.toLowerCase();
  afterRows.push({status:afterStatus,late_minutes:newLateMinutes});
  const eligible=afterRows.filter((r:any)=>["present","late","absent"].includes(r.status));
  const attended=eligible.filter((r:any)=>["present","late"].includes(r.status)).length;
  const onTime=eligible.filter((r:any)=>r.status==="present").length;
  const afterAttendance=eligible.length?Number((attended/eligible.length*100).toFixed(2)):0;
  const afterPunctuality=attended?Number((onTime/attended*100).toFixed(2)):0;
  const typing=Number(snapshot?.typing_score??0),tests=Number(snapshot?.tests_score??0),diary=Number(snapshot?.diary_score??0);
  const beforeComposite=Number(snapshot?.composite_score??(typing*0.35+tests*0.30+diary*0.10+beforeScores.attendanceScore*0.15+beforeScores.punctualityScore*0.10));
  const statusMap:Record<string,string>={present:"Present",late:"Late",absent:"Absent",leave:"Approved Leave"};
  const afterComposite=Number((typing*0.35+tests*0.30+diary*0.10+afterAttendance*0.15+afterPunctuality*0.10).toFixed(2));
  const {data:badge}=await admin.from("student_badges").select("tier").eq("student_id",entry.student_id).eq("badge_kind","overall_mastery").order("created_at",{ascending:false}).limit(1).maybeSingle();
  return {
    studentName:profile?.full_name??"",dateStr:entry.instructional_date,
    before:{status:statusMap[entry.status]??entry.status,lateMinutes:Number(entry.late_minutes??0),attendancePct:beforeScores.attendanceScore,punctualityPct:beforeScores.punctualityScore,compositeScore:beforeComposite,masteryBadge:badge?.tier??"None"},
    after:{status:newStatus,lateMinutes:newLateMinutes,attendancePct:afterAttendance,punctualityPct:afterPunctuality,compositeScore:afterComposite,masteryBadge:badge?.tier??"None"},
  };
}
async function saveAttendance(ctx:Ctx,studentId:string,statusLabel:string,lateMinutes:number,checkIn:string,checkOut:string,note:string,dateStr:string) {
  const {data:student}=await admin.from("profiles").select("*").eq("id",studentId).eq("role","student").maybeSingle();
  if(!student||!batchAllowed(ctx,student.assigned_batch_id)) throw new Error("Student is outside your assigned batch.");
  const batchId=student.assigned_batch_id;
  const status=({Present:"present",Late:"late",Absent:"absent","Approved Leave":"leave",Leave:"leave"} as Record<string,string>)[statusLabel]??statusLabel.toLowerCase();
  if(!["present","late","absent","leave"].includes(status)) throw new Error("Invalid attendance status.");
  const timeIso=(value:string)=>value?new Date(`${dateStr}T${value}:00+05:00`).toISOString():null;
  const {data:before}=await admin.from("attendance_records").select("*").eq("student_id",studentId).eq("instructional_date",dateStr).maybeSingle();
  const patch={
    student_id:studentId,batch_id:batchId,instructional_date:dateStr,status,
    clock_in_at:status==="present"||status==="late"?timeIso(checkIn):null,
    clock_out_at:status==="present"||status==="late"?timeIso(checkOut):null,
    late_minutes:status==="late"?Math.max(0,lateMinutes):0,
    admin_note:note||null,marked_by:before?.marked_by??ctx.user.id,updated_by:ctx.user.id,
  };
  const {data:after,error}=await admin.from("attendance_records").upsert(patch,{onConflict:"student_id,instructional_date"}).select("*").single();
  if(error) throw error;
  await logAudit(ctx,before?"attendance.updated":"attendance.marked","attendance_records",after.id,batchId,before,after);
  await recalculateAttendanceSnapshots(studentId,batchId,dateStr);
  return after;
}
async function adminCourses(ctx: Ctx) {
  const [courses,modules,lectures,syllabus,sources,announcements]=await Promise.all([
    admin.from("courses").select("*").order("sort_order"),
    admin.from("course_modules").select("*").order("sort_order"),
    admin.from("lectures").select("*").order("instructional_date",{ascending:false}).limit(100),
    admin.from("syllabus_items").select("*").order("sort_order"),
    admin.from("source_resources").select("*").order("created_at",{ascending:false}),
    admin.from("announcements").select("*").order("created_at",{ascending:false}),
  ]);
  const inScope=(x:any)=>ctx.profile.role==="super_admin"||!x.batch_id||x.batch_id===ctx.profile.assigned_batch_id;
  const courseById=new Map((courses.data??[]).map((x:any)=>[x.id,x]));
  const moduleById=new Map((modules.data??[]).map((x:any)=>[x.id,x]));
  const batchName=async(id:string|null)=>{if(!id)return "ALL";const {data}=await admin.from("batches").select("sort_order").eq("id",id).maybeSingle();return data?uiBatchId(data.sort_order):"ALL";};
  return {
    courses:(courses.data??[]).map((x:any)=>({
      id:courseId(x.slug),title:x.name_en,titleUr:x.name_ur,shortDesc:x.metadata?.shortDesc??x.description_en??"",
      overview:x.metadata?.overview??x.description_en??"",icon:x.metadata?.icon??"computer",
      syllabusTopics:x.metadata?.syllabusTopics??[],published:x.is_active,category:x.category,
      submodules:(modules.data??[]).filter((m:any)=>m.course_id===x.id).map((m:any)=>({id:m.slug,title:m.name_en,titleUr:m.name_ur})),
    })),
    lectures:await Promise.all((lectures.data??[]).filter(inScope).map(async(x:any)=>({
      id:x.id,title:x.title_en,titleUr:x.title_ur,summary:x.body_en??"",externalVideoUrl:x.external_video_url??"",
      dateStr:x.instructional_date,courseId:courseId(courseById.get(x.course_id)?.slug??""),
      submodule:moduleById.get(x.module_id)?.name_en??"",batchId:await batchName(x.batch_id),status:x.status,
    }))),
    syllabusItems:(syllabus.data??[]).map((x:any)=>({
      id:x.id,courseId:courseId(courseById.get(x.course_id)?.slug??""),
      submodule:moduleById.get(x.module_id)?.name_en??"",title:x.title_en,titleUr:x.title_ur,
      description:x.description_en??"",sortOrder:x.sort_order,status:x.status,
    })),
    sources:await Promise.all((sources.data??[]).filter(inScope).map(async(x:any)=>{
      const {data:m}=x.media_object_id?await admin.from("media_objects").select("original_filename").eq("id",x.media_object_id).maybeSingle():{data:null};
      return {id:x.id,title:x.title_en,titleUr:x.title_ur,description:x.description_en??"",
        resourceType:x.resource_type,courseId:courseId(courseById.get(x.course_id)?.slug??""),
        submodule:moduleById.get(x.module_id)?.name_en??"",batchId:await batchName(x.batch_id),
        externalUrl:x.external_url??"",fileName:m?.original_filename??"",mediaObjectId:x.media_object_id??null};
    })),
    announcements:await Promise.all((announcements.data??[]).filter(inScope).map(async(x:any)=>({
      id:x.id,title:x.title_en,body:x.body_en,batchId:await batchName(x.batch_id),
      pinned:Boolean(x.is_pinned),status:x.status,
    }))),
  };
}
async function adminDiaries(ctx: Ctx) {
  let q=admin.from("daily_diary_entries").select("*").order("instructional_date",{ascending:false}).limit(250);
  if(ctx.profile.role==="batch_admin") {
    const ids=await getStudentRows(ctx);
    if(!ids.length)return {diaries:[]};
    q=q.in("student_id",ids.map((x:any)=>x.id));
  }
  const {data,error}=await q;
  if(error) throw error;
  const mediaIds=(data??[]).map((x:any)=>x.media_object_id).filter(Boolean);
  const media=mediaIds.length?await admin.from("media_objects").select("id,original_filename,file_size_bytes").in("id",mediaIds).eq("processing_status","ready"):{data:[]};
  const mediaMap=new Map((media.data??[]).map((x:any)=>[x.id,x]));
  const statusMap:Record<string,string>={submitted:"Pending Review",pending:"Pending Review",approved:"Approved",needs_revision:"Needs Revision",rejected:"Needs Revision",deleted:"Deleted"};
  const diaries=[];
  for(const d of data??[]) {
    const {data:p}=await admin.from("profiles").select("id,full_name,student_code,assigned_batch_id").eq("id",d.student_id).maybeSingle();
    const {data:b}=p?.assigned_batch_id?await admin.from("batches").select("sort_order").eq("id",p.assigned_batch_id).maybeSingle():{data:null};
    const file=mediaMap.get(d.media_object_id);
    diaries.push({
      id:d.id,studentId:d.student_id,studentName:p?.full_name??"",rollNo:p?.student_code??"",
      batchId:b?uiBatchId(b.sort_order):"",dateStr:d.instructional_date,summary:d.summary??"",
      fileName:file?.original_filename??"Diary image",sizeBytes:Number(file?.file_size_bytes??0),
      mediaObjectId:d.media_object_id??null,reviewStatus:statusMap[d.status]??d.status,
      moderationNote:d.moderation_note??"",
    });
  }
  return {diaries};
}
async function adminFees(ctx: Ctx) {
  const profiles=await getStudentRows(ctx);
  const ids=profiles.map((p:any)=>p.id);
  const [payments,plans]=ids.length?await Promise.all([
    admin.from("fee_payments").select("*").in("student_id",ids).order("paid_at",{ascending:false}),
    admin.from("fee_plans").select("*").in("student_id",ids),
  ]):[{data:[]},{data:[]}];
  const planIds=(plans.data??[]).map((x:any)=>x.id);
  const installments=planIds.length?await admin.from("fee_installments").select("*").in("fee_plan_id",planIds).order("due_date"):{data:[]};
  const studentMap=new Map(profiles.map((p:any)=>[p.id,p]));
  const batchFor=async(profile:any)=>{if(!profile?.assigned_batch_id)return "BATCH_1";const {data}=await admin.from("batches").select("sort_order").eq("id",profile.assigned_batch_id).maybeSingle();return data?uiBatchId(data.sort_order):"BATCH_1";};
  const transactions=[];
  for(const p of payments.data??[]) {
    const profile=studentMap.get(p.student_id);
    transactions.push({
      id:p.id,receiptNo:p.receipt_number,studentId:p.student_id,batchId:await batchFor(profile),
      amountPkr:Number(p.amount_paid??0),monthLabel:p.period_covered??"",method:p.payment_method??"",
      paidAt:p.paid_at,status:p.status==="voided"?"Voided":"Recorded",voidReason:p.void_reason??"",
    });
  }
  const students=await Promise.all(profiles.map(async(p:any)=>{
    const enriched=await enrichStudent(p);
    return {...enriched,feesPaidPkr:enriched.feesPaidPkr??0,feesDuePkr:enriched.feesDuePkr??0};
  }));
  const feeInstallments=(installments.data??[]).map((x:any)=>({
    id:x.id,studentId:(plans.data??[]).find((p:any)=>p.id===x.fee_plan_id)?.student_id??"",
    periodLabel:x.period_label,dueDate:x.due_date,amountDuePkr:Number(x.amount_due),status:x.status,
  }));
  return {students,transactions,feeInstallments};
}
async function adminContent(ctx: Ctx) {
  const [profiles,certs,testimonials,portfolio,awards,pages,blogs,courses,modules,media]=await Promise.all([
    getStudentRows(ctx),
    admin.from("certificates").select("*").order("issue_date",{ascending:false}).limit(100),
    admin.from("testimonials").select("*").order("created_at",{ascending:false}),
    admin.from("portfolio_items").select("*").order("created_at",{ascending:false}).limit(100),
    admin.from("showcase_awards").select("*").order("created_at",{ascending:false}),
    admin.from("site_pages").select("*").eq("page_key","home"),
    admin.from("blog_posts").select("*").order("created_at",{ascending:false}),
    admin.from("courses").select("id,slug,name_en").order("sort_order"),
    admin.from("course_modules").select("id,slug,name_en"),
    admin.from("media_objects").select("id,original_filename").eq("processing_status","ready"),
  ]);
  const scopeIds=new Set(profiles.map((p:any)=>p.id));
  const filterStudent=(x:any)=>ctx.profile.role==="super_admin"||scopeIds.has(x.student_id);
  const courseById=new Map((courses.data??[]).map((x:any)=>[x.id,x]));
  const moduleById=new Map((modules.data??[]).map((x:any)=>[x.id,x]));
  const mediaById=new Map((media.data??[]).map((x:any)=>[x.id,x]));
  const home=pages.data?.find((p:any)=>p.locale==="en")?.content_json??{};
  const mappedCerts=await Promise.all((certs.data??[]).filter(filterStudent).map(async(x:any)=>{
    const {data:p}=await admin.from("profiles").select("full_name,student_code").eq("id",x.student_id).maybeSingle();
    const code=(await hmacHex("certificate:"+x.id)).slice(0,32).toUpperCase();
    return {
      id:x.id,studentId:x.student_id,studentName:p?.full_name??"",rollNo:p?.student_code??"",
      credentialTitle:x.credential_title,issueDate:x.issue_date,codeHint:code.slice(-6),
      status:x.status==="active"?"Valid":x.status==="revoked"?"Revoked":"Expired",
      revocationReason:x.revocation_reason??"",certificateType:x.certificate_type,
    };
  }));
  const mappedTestimonials=[];
  for(const x of (testimonials.data??[]).filter((x:any)=>x.student_id?filterStudent(x):batchAllowed(ctx,x.batch_id))) {
    const {data:p}=x.student_id?await admin.from("profiles").select("full_name,assigned_batch_id").eq("id",x.student_id).maybeSingle():{data:null};
    const {data:b}=x.batch_id?await admin.from("batches").select("sort_order").eq("id",x.batch_id).maybeSingle():{data:null};
    mappedTestimonials.push({
      id:x.id,studentName:x.display_name||p?.full_name||"",batchId:b?uiBatchId(b.sort_order):"",
      courseTitle:x.course_title_en??"",quote:x.quote_en,quoteUr:x.quote_ur,
      status:x.status==="approved"?"Published":x.status==="pending"?"Draft":x.status==="rejected"?"Rejected":"Revoked",
    });
  }
  const mappedShowcase=[];
  for(const x of (portfolio.data??[]).filter(filterStudent)) {
    const mediaItem=mediaById.get(x.media_object_id);
    mappedShowcase.push({
      id:x.id,title:x.title,courseId:courseId(courseById.get(x.course_id)?.slug??""),
      consentToShowcase:["pending","approved"].includes(x.consent_status),
      adminShowcaseStatus:x.status==="published"?"Published":x.consent_status==="rejected"?"Rejected":x.consent_status==="approved"?"Approved":"Private",
      studentId:x.student_id,itemType:x.item_type,fileName:mediaItem?.original_filename??"",
      externalUrl:x.external_url??"",mediaObjectId:x.media_object_id??null,
    });
  }
  const mappedAwards=[];
  for(const x of (awards.data??[]).filter(filterStudent)) {
    const {data:p}=await admin.from("profiles").select("id,full_name,assigned_batch_id").eq("id",x.student_id).maybeSingle();
    const {data:b}=p?.assigned_batch_id?await admin.from("batches").select("sort_order").eq("id",p.assigned_batch_id).maybeSingle():{data:null};
    const enriched=p?await enrichStudent(p):null;
    mappedAwards.push({
      id:x.id,studentId:x.student_id,studentName:p?.full_name??"",
      batchId:b?uiBatchId(b.sort_order):"",awardType:x.award_type,
      periodLabel:`${x.period_start??""} – ${x.period_end??""}`,
      compositeScore:Number(enriched?.compositeScore??0),masteryBadge:enriched?.masteryBadge??"None",
      status:x.status,overrideReason:x.override_reason??"",
    });
  }
  const mappedBlogs=(blogs.data??[]).map((x:any)=>({
    id:x.id,title:x.title_en,category:x.category??"Learning Resources",
    courseId:courseId(courseById.get(x.course_id)?.slug??""),summary:x.excerpt_en??"",publishedAt:x.published_at,
  }));
  return {
    students:await Promise.all(profiles.map(enrichStudent)),
    certificates:mappedCerts,testimonials:mappedTestimonials,showcaseItems:mappedShowcase,
    showcaseAwards:mappedAwards,blogArticles:mappedBlogs,
    siteSettings:{
      heroTagline:home.heroTagline??"Digital Skills • Freelancing • Practical Learning",
      heroHeading:home.heroHeading??"Build Your Future with Digital Skills",
      heroSubheading:home.heroSubheading??"Practical digital training for students in Sadiqabad.",
      announcementBanner:home.announcementBanner??"",
      certificateSignatory:home.certificateSignatory??"Mr. Adeel Bhatti",
      signatoryRole:home.signatoryRole??"CEO & Lead Instructor",
    },
    sampleVerifyCode:"",
  };
}
function slugify(value:string) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80)||`article-${randomToken().slice(0,8)}`;
}
function pdfEscape(value:string) {
  return value.replace(/[^\x20-\x7E]/g,"?").replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)");
}
function makePdf(lines:string[]) {
  const safe=lines.slice(0,48).map(pdfEscape);
  let content="BT\n/F1 11 Tf\n50 790 Td\n14 TL\n";
  for(const line of safe) content+=`(${line}) Tj\nT*\n`;
  content+="ET";
  const objects=[
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf="%PDF-1.4\n",offsets=[0];
  for(let i=0;i<objects.length;i++){offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${objects[i]}\nendobj\n`;}
  const xref=pdf.length;
  pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
  for(let i=1;i<offsets.length;i++)pdf+=String(offsets[i]).padStart(10,"0")+" 00000 n \n";
  pdf+=`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}
function pdfResponse(lines:string[],filename:string,origin:string|null) {
  return new Response(makePdf(lines),{status:200,headers:{
    "content-type":"application/pdf","content-disposition":`attachment; filename="${filename}"`,
    "cache-control":"no-store",...cors(origin),
  }});
}
async function reportLines(ctx:Ctx,studentId:string,reportType:string,fromDate:string,toDate:string) {
  const {data:profile}=await admin.from("profiles").select("*").eq("id",studentId).eq("role","student").maybeSingle();
  if(!profile||!batchAllowed(ctx,profile.assigned_batch_id)) throw new Error("Student not found in your assigned batch.");
  const student=await enrichStudent(profile);
  const [attendance,typing,tests,payments,certs]=await Promise.all([
    admin.from("attendance_records").select("*").eq("student_id",studentId).gte("instructional_date",fromDate).lte("instructional_date",toDate).order("instructional_date"),
    admin.from("typing_sessions").select("*").eq("student_id",studentId).gte("instructional_date",fromDate).lte("instructional_date",toDate).order("instructional_date"),
    admin.from("daily_test_attempts").select("score_percent,status,submitted_at,daily_tests!inner(scheduled_for_date)").eq("student_id",studentId).gte("daily_tests.scheduled_for_date",fromDate).lte("daily_tests.scheduled_for_date",toDate),
    admin.from("fee_payments").select("*").eq("student_id",studentId).gte("paid_at",new Date(fromDate+"T00:00:00+05:00").toISOString()).lte("paid_at",new Date(toDate+"T23:59:59+05:00").toISOString()).order("paid_at"),
    admin.from("certificates").select("*").eq("student_id",studentId).order("issue_date",{ascending:false}),
  ]);
  const present=(attendance.data??[]).filter((x:any)=>["present","late"].includes(x.status)).length;
  const absent=(attendance.data??[]).filter((x:any)=>x.status==="absent").length;
  const leave=(attendance.data??[]).filter((x:any)=>x.status==="leave").length;
  const avg=(rows:any[],field:string)=>rows.length?rows.reduce((n,x)=>n+Number(x[field]??0),0)/rows.length:0;
  const lines=[
    "THE INSPIRE BUSINESS ACADEMY — STUDENT REPORT",
    `Student: ${student.fullName} | Roll No: ${student.rollNo}`,
    `Batch: ${student.batchId} | Period: ${fromDate} to ${toDate}`,
    `Report: ${reportType}`,
    "----------------------------------------------",
  ];
  if(reportType==="attendance"||reportType==="weekly-student"||reportType==="daily-batch") lines.push(`Attendance: Present/Late ${present}, Absent ${absent}, Leave ${leave}, Overall ${student.attendancePct}%`);
  if(reportType==="typing"||reportType==="weekly-student") lines.push(`English typing: ${student.englishWpm} WPM, ${student.englishAccuracy}% accuracy`,`Urdu typing: ${student.urduWpm} WPM, ${student.urduAccuracy}% accuracy`,`Completed sessions in period: ${(typing.data??[]).filter((x:any)=>x.status==="completed").length}`);
  if(reportType==="daily-tests"||reportType==="weekly-student") lines.push(`Daily tests completed: ${(tests.data??[]).filter((x:any)=>x.status==="submitted").length}`,`Average test score: ${student.dailyTestAvgPct}%`);
  if(reportType==="fees") {
    lines.push(`Total paid in period: Rs.${(payments.data??[]).reduce((n:number,x:any)=>n+Number(x.amount_paid??0),0)}/-`,`Current balance: Rs.${student.feesDuePkr}/-`);
    for(const p of payments.data??[])lines.push(`Receipt ${p.receipt_number??""}: Rs.${p.amount_paid} — ${p.period_covered??""} — ${p.status}`);
  }
  if(reportType==="certificates") {
    lines.push(`Composite score: ${student.compositeScore}`,`Overall badge: ${student.masteryBadge}`);
    for(const cert of certs.data??[])lines.push(`${cert.credential_title} — ${cert.issue_date} — ${cert.status}`);
  }
  lines.push(`Composite score: ${student.compositeScore}`,`Overall mastery badge: ${student.masteryBadge}`);
  return {student,lines,attendance:attendance.data??[],typing:typing.data??[],tests:tests.data??[],payments:payments.data??[]};
}
Deno.serve(async (req: Request) => {
  const origin=req.headers.get("origin");
  if(req.method==="OPTIONS") return new Response(null,{status:204,headers:cors(origin)});
  const url=new URL(req.url);
  // Supabase's gateway/runtime may expose either the full function URL or only
  // the forwarded suffix. Normalize both forms to the app's canonical /api/* path.
  const prefix="/functions/v1/iba-api";
  const prefixIndex=url.pathname.indexOf(prefix);
  let path=prefixIndex>=0?url.pathname.slice(prefixIndex+prefix.length)||"/":url.pathname;
  const apiMarker=path.lastIndexOf("/api/");
  if(apiMarker>=0) path=path.slice(apiMarker);
  else if(/^\/(auth|student|admin|media|inquiries|certificates|public)(\/|$)/.test(path)) path="/api"+path;
  const method=req.method.toUpperCase();
  try {
    const {ctx,error}=await context(req);
    if(error) return error;
    const c=ctx!;
    if(path==="/api/health"&&method==="GET") return json({ok:true,service:"iba-api",database:"connected",authConfigured:true},200,origin);

    if(path==="/api/auth/bootstrap-status"&&method==="GET") {
      const {count,error}=await admin.from("profiles").select("id",{count:"exact",head:true}).eq("role","super_admin");
      if(error) throw error;
      return json({needsSuperAdminClaim:!count},200,origin);
    }
    if(path==="/api/auth/claim-admin"&&method==="POST") {
      const {data:bootstrap}=await admin.from("academy_bootstrap").select("*").eq("singleton",true).maybeSingle();
      if(!bootstrap?.owner_email) return fail("The academy owner's email address must be configured before the first administrator can be invited.",503,origin);
      if(bootstrap.claimed_at) return fail("The first Super Admin invitation has already been issued.",409,origin);
      const {count}=await admin.from("profiles").select("id",{count:"exact",head:true}).eq("role","super_admin");
      if(count) return fail("The first Super Admin account has already been created.",409,origin);
      const token=randomToken();
      const tokenHash=await textHash(token);
      const redirectTo=`${APP_ORIGIN}/admin/login?activate=${encodeURIComponent(token)}`;
      const {data:invite,error:inviteError}=await admin.auth.admin.inviteUserByEmail(bootstrap.owner_email,{
        data:{full_name:"Mr. Adeel Bhatti",role:"super_admin"},
        redirectTo,
      });
      if(inviteError||!invite.user) throw inviteError??new Error("Unable to send the Super Admin invitation email.");
      const {error:profileError}=await admin.from("profiles").insert({
        id:invite.user.id,role:"super_admin",account_status:"pending_activation",
        full_name:"Mr. Adeel Bhatti",created_by:null,must_change_password:true,
      });
      if(profileError) throw profileError;
      const {error:tokenError}=await admin.from("account_activation_tokens").insert({
        user_id:invite.user.id,token_hash:tokenHash,expected_portal:"admin",
        expires_at:new Date(Date.now()+7*86400000).toISOString(),
      });
      if(tokenError) throw tokenError;
      const {error:claimError}=await admin.from("academy_bootstrap").update({claimed_at:new Date().toISOString()}).eq("singleton",true);
      if(claimError) throw claimError;
      return json({ok:true,message:"A single-use Super Admin activation link has been sent to the academy owner's email address."},201,origin);
    }
    if(path==="/api/auth/login"&&method==="POST") {
      const body=await req.json().catch(()=>({}));
      const identifier=String(body.identifier??"").trim();
      const password=String(body.password??"");
      const portal=body.portal==="admin"?"admin":"student";
      if(!identifier||!password) return fail("Enter your login ID and password.",400,origin);
      let email=identifier.toLowerCase();
      if(!identifier.includes("@")) {
        const {data:profile}=await admin.from("profiles").select("id,student_code,phone").or(`student_code.ilike.${identifier},phone.eq.${identifier}`).maybeSingle();
        if(!profile) return fail("Incorrect login ID or password.",401,origin);
        const {data:authUser,error:getError}=await admin.auth.admin.getUserById(profile.id);
        if(getError||!authUser.user?.email) return fail("This account is not ready for sign in.",403,origin);
        email=authUser.user.email;
      }
      const {data,error:loginError}=await authClient.auth.signInWithPassword({email,password});
      if(loginError||!data.session||!data.user) return fail("Incorrect login ID or password.",401,origin);
      const {data:profile}=await admin.from("profiles").select("*").eq("id",data.user.id).maybeSingle();
      if(!profile||profile.account_status!=="active") {
        await authClient.auth.signOut();
        return fail("Your academy account is not active. Use your single-use activation link or contact the academy.",403,origin);
      }
      if(portal==="student"&&profile.role!=="student") return fail("Use the Admin Portal to sign in with this account.",403,origin);
      if(portal==="admin"&&!["super_admin","batch_admin"].includes(profile.role)) return fail("Use the Student Portal to sign in with this account.",403,origin);
      const userCtx:Ctx={user:data.user,profile,token:data.session.access_token,admin,auth:authClient};
      return json({token:data.session.access_token,refreshToken:data.session.refresh_token,user:await safeUser(userCtx)},200,origin);
    }
    if(path==="/api/auth/activate"&&method==="POST") {
      const body=await req.json().catch(()=>({}));
      const token=String(body.token??"");
      const password=String(body.newPassword??"");
      const expected=body.expectedPortal==="admin"?"admin":"student";
      if(token.length<32||password.length<10) return fail("Activation token or password is invalid. Use a password of at least 10 characters.",400,origin);
      const tokenHash=await textHash(token);
      const {data:activation,error:tokenError}=await admin.from("account_activation_tokens").select("*").eq("token_hash",tokenHash).is("used_at",null).gt("expires_at",new Date().toISOString()).maybeSingle();
      if(tokenError||!activation) return fail("This activation link is expired or has already been used.",400,origin);
      if(activation.expected_portal!==expected) return fail("This activation link belongs to a different portal.",403,origin);
      const {data:updated,error:updateError}=await admin.auth.admin.updateUserById(activation.user_id,{password,email_confirm:true});
      if(updateError||!updated.user) throw updateError??new Error("Unable to activate account.");
      await admin.from("profiles").update({account_status:"active",must_change_password:false}).eq("id",activation.user_id);
      await admin.from("account_activation_tokens").update({used_at:new Date().toISOString()}).eq("id",activation.id);
      const {data:session,error:sessionError}=await authClient.auth.signInWithPassword({email:updated.user.email!,password});
      if(sessionError||!session.session) throw sessionError??new Error("Account activated but sign-in could not be completed.");
      const {data:profile}=await admin.from("profiles").select("*").eq("id",activation.user_id).single();
      const userCtx:Ctx={user:session.user,profile,token:session.session.access_token,admin,auth:authClient};
      return json({token:session.session.access_token,user:await safeUser(userCtx)},200,origin);
    }
    if(path==="/api/auth/logout"&&method==="POST") {
      if(c.user) await c.auth.auth.signOut({scope:"local"});
      return json({ok:true},200,origin);
    }
    if(path==="/api/auth/me"&&method==="GET") {
      if(!c.user) return fail("Authentication required.",401,origin);
      return json({user:await safeUser(c)},200,origin);
    }
    if(path==="/api/media/authorize-upload"&&method==="POST") {
      const body=await req.json().catch(()=>({}));
      if(!c.profile||!["super_admin","batch_admin","student"].includes(c.profile.role)) return fail("Sign in with an active academy account before uploading files.",401,origin);
      if(c.profile.account_status!=="active") return fail("Your academy account is not active.",403,origin);
      const purpose=String(body.purpose??"");
      const mime=String(body.mimeType??"").toLowerCase();
      const size=Math.max(0,Number(body.size)||0);
      const filename=String(body.filename??"file").replace(/[\\/\\0]/g,"_").slice(0,160);
      const studentPurpose=["daily_diary_image","portfolio_image","portfolio_document"].includes(purpose);
      const adminPurpose=["course_resource","academy_asset","blog_cover","testimonial_media"].includes(purpose);
      if(c.profile.role==="student"&&!studentPurpose) return fail("Students cannot upload this type of academy media.",403,origin);
      if(c.profile.role!=="student"&&!adminPurpose) return fail("This upload purpose is not permitted for administrators.",403,origin);
      const allowed=new Set(["image/webp","application/pdf","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","application/vnd.openxmlformats-officedocument.presentationml.presentation","text/plain"]);
      if(!allowed.has(mime)) return fail("This file type is not supported. Images must be re-encoded as WebP; documents may be PDF, DOCX, XLSX, PPTX or TXT.",415,origin);
      const maxBytes=purpose==="daily_diary_image"?1572864:purpose==="portfolio_image"?5242880:purpose==="portfolio_document"?20971520:purpose==="academy_asset"?5242880:26214400;
      if(size<=0||size>maxBytes) return fail("The file exceeds the allowed size for this upload purpose.",413,origin);
      if(["daily_diary_image","portfolio_image"].includes(purpose)&&mime!=="image/webp") return fail("Images must be compressed and re-encoded as WebP before upload.",415,origin);
      if(c.profile.role==="student") {
        const {data:used}=await admin.from("media_objects").select("file_size_bytes").eq("owner_id",c.user.id).in("processing_status",["ready","pending"]);
        const usedBytes=(used??[]).reduce((n:number,x:any)=>n+Number(x.file_size_bytes??0),0);
        if(usedBytes+size>250*1024*1024) return fail("Your portfolio media quota is 250 MB. Remove an old item or choose a smaller file.",413,origin);
      }
      const visibility=purpose==="academy_asset"?"public":"private";
      const bucketScope=visibility==="public"?"public":"private";
      const ext=mime==="image/webp"?"webp":mime==="application/pdf"?"pdf":mime.endsWith("wordprocessingml.document")?"docx":mime.endsWith("spreadsheetml.sheet")?"xlsx":mime.endsWith("presentationml.presentation")?"pptx":"txt";
      const id=crypto.randomUUID();
      const ownerPath=c.profile.role==="student"?"students/"+c.user.id:"admins/"+c.user.id;
      const objectKey=ownerPath+"/"+purpose+"/"+id+"."+ext;
      const {error}=await admin.from("media_objects").insert({
        id,owner_id:c.user.id,bucket_scope:bucketScope,object_key:objectKey,
        original_filename:filename,mime_type:mime,file_size_bytes:size,purpose,
        visibility,processing_status:"pending",
      });
      if(error) throw error;
      return json({mediaObjectId:id,objectKey,bucketScope,mimeType:mime,maxBytes},201,origin);
    }
    if(path==="/api/media/complete-upload"&&method==="POST") {
      const provided=req.headers.get("x-iba-worker-secret")??"";
      const hash=await textHash(provided);
      const {data:expected}=await admin.from("internal_worker_secrets").select("secret_hash").eq("name","cloudflare-pages-worker").eq("is_active",true).maybeSingle();
      if(!expected||hash!==expected.secret_hash) return fail("Worker authentication failed.",403,origin);
      const body=await req.json().catch(()=>({}));
      const {data:before}=await admin.from("media_objects").select("*").eq("id",String(body.mediaObjectId??"")).eq("processing_status","pending").maybeSingle();
      if(!before||before.object_key!==String(body.objectKey??"")) return fail("Pending media record not found.",404,origin);
      const size=Number(body.fileSizeBytes??0);
      if(size<=0||size>Number(before.file_size_bytes)) return fail("Uploaded media size does not match its authorization.",400,origin);
      const {data:after,error}=await admin.from("media_objects").update({file_size_bytes:size,checksum_sha256:String(body.checksumSha256??""),processing_status:"ready"}).eq("id",before.id).select("*").single();
      if(error) throw error;
      return json({ok:true,mediaObjectId:after.id},200,origin);
    }
    if(path==="/api/media/authorize-download"&&method==="GET") {
      const id=url.searchParams.get("id")??"";
      const {data:media}=await admin.from("media_objects").select("*").eq("id",id).eq("processing_status","ready").maybeSingle();
      if(!media) return fail("Media file not found.",404,origin);
      let allowed=media.visibility==="public"&&media.bucket_scope==="public";
      if(c.profile?.role==="super_admin") allowed=true;
      if(c.profile?.role==="batch_admin") {
        if(media.owner_id===c.user.id) allowed=true;
        const {data:owner}=media.owner_id?await admin.from("profiles").select("assigned_batch_id").eq("id",media.owner_id).maybeSingle():{data:null};
        if(owner?.assigned_batch_id===c.profile.assigned_batch_id) allowed=true;
        const {data:source}=await admin.from("source_resources").select("id,batch_id").eq("media_object_id",media.id).eq("status","published").maybeSingle();
        if(source&&(!source.batch_id||source.batch_id===c.profile.assigned_batch_id)) allowed=true;
      }
      if(c.profile?.role==="student") {
        if(media.owner_id===c.user.id) allowed=true;
        const {data:source}=await admin.from("source_resources").select("id,batch_id,course_id").eq("media_object_id",media.id).eq("status","published").maybeSingle();
        if(source&&(!source.batch_id||source.batch_id===c.profile.assigned_batch_id)) {
          const {data:enroll}=source.course_id?await admin.from("student_enrollments").select("id").eq("student_id",c.user.id).eq("course_id",source.course_id).eq("status","active").maybeSingle():{data:{id:"public-resource"}};
          if(enroll) allowed=true;
        }
      }
      const {data:showcase}=await admin.from("portfolio_items").select("id").eq("media_object_id",media.id).eq("visibility","public_showcase").eq("consent_status","approved").not("consent_recorded_at","is",null).eq("status","published").maybeSingle();
      if(showcase) allowed=true;
      if(!allowed) return fail("You do not have permission to view this file.",403,origin);
      return json({objectKey:media.object_key,bucketScope:media.bucket_scope,mimeType:media.mime_type,filename:media.original_filename,visibility:media.visibility,purpose:media.purpose},200,origin);
    }
    if(path==="/api/media/authorize-delete"&&method==="POST") {
      const body=await req.json().catch(()=>({}));
      const {data:media}=await admin.from("media_objects").select("*").eq("id",String(body.mediaObjectId??"")).eq("processing_status","ready").maybeSingle();
      if(!media) return fail("Media file not found.",404,origin);
      let allowed=media.owner_id===c.user.id||c.profile?.role==="super_admin";
      if(c.profile?.role==="batch_admin") {
        const {data:owner}=media.owner_id?await admin.from("profiles").select("assigned_batch_id").eq("id",media.owner_id).maybeSingle():{data:null};
        if(owner?.assigned_batch_id===c.profile.assigned_batch_id) allowed=true;
      }
      if(!allowed) return fail("You cannot delete this file.",403,origin);
      const {data:refs}=await admin.from("daily_diary_entries").select("id").eq("media_object_id",media.id).limit(1);
      const {data:portfolioRefs}=await admin.from("portfolio_items").select("id").eq("media_object_id",media.id).limit(1);
      const {data:sourceRefs}=await admin.from("source_resources").select("id").eq("media_object_id",media.id).limit(1);
      if((refs?.length??0)+(portfolioRefs?.length??0)+(sourceRefs?.length??0)>0) return fail("This file is attached to an academy record. Remove or replace that record first.",409,origin);
      return json({objectKey:media.object_key,bucketScope:media.bucket_scope},200,origin);
    }
    if(path==="/api/media/complete-delete"&&method==="POST") {
      const provided=req.headers.get("x-iba-worker-secret")??"";
      const hash=await textHash(provided);
      const {data:expected}=await admin.from("internal_worker_secrets").select("secret_hash").eq("name","cloudflare-pages-worker").eq("is_active",true).maybeSingle();
      if(!expected||hash!==expected.secret_hash) return fail("Worker authentication failed.",403,origin);
      const body=await req.json().catch(()=>({}));
      const {error}=await admin.from("media_objects").update({processing_status:"deleted",deleted_at:new Date().toISOString()}).eq("id",String(body.mediaObjectId??""));
      if(error) throw error;
      return json({ok:true},200,origin);
    }
    if(path==="/api/public/home"&&method==="GET") return json(await publicHome(),200,origin);
    if(path==="/api/public/resources"&&method==="GET") return json(await publicResources(),200,origin);
    if(path==="/api/certificates/verify"&&method==="POST") {
      const body=await req.json().catch(()=>({}));
      const code=String(body.verificationCode??"").trim();
      if(!code) return fail("Enter a certificate verification code.",400,origin);
      const hash=await textHash(code);
      const {data:cert}=await admin.from("certificates").select("id,student_id,credential_title,issue_date,status").eq("verification_nonce_hash",hash).maybeSingle();
      if(!cert||cert.status!=="active") return json({valid:false},200,origin);
      const {data:profile}=await admin.from("profiles").select("full_name").eq("id",cert.student_id).maybeSingle();
      return json({valid:true,studentName:profile?.full_name??"",credentialTitle:cert.credential_title,issueDate:cert.issue_date},200,origin);
    }
    if(path==="/api/inquiries"&&method==="POST") {
      const body=await req.json().catch(()=>({}));
      const workerSecret=req.headers.get("x-iba-worker-secret")??"";
      const workerHash=await textHash(workerSecret);
      const {data:expectedSecret}=await admin.from("internal_worker_secrets").select("secret_hash").eq("name","cloudflare-pages-worker").eq("is_active",true).maybeSingle();
      if(!expectedSecret||workerHash!==expectedSecret.secret_hash||req.headers.get("x-iba-turnstile-verified")!=="true") {
        return fail("Admissions verification failed. Please refresh the page and try again.",403,origin);
      }
      const courseSlug=String(body.courseInterest??"");
      const {data:course}=await admin.from("courses").select("id").eq("slug",courseSlug).maybeSingle();
      const {data:batch}=await admin.from("batches").select("id").eq("sort_order",Number(String(body.preferredBatch??"").replace("BATCH_",""))).maybeSingle();
      const {data,error}=await admin.from("inquiries").insert({
        full_name:String(body.fullName??"").trim(),phone:String(body.phone??"").trim(),
        course_id:course?.id??null,preferred_batch_id:batch?.id??null,
        message:String(body.message??"").slice(0,3000),privacy_consent:Boolean(body.privacyConsent),
        status:"new",
      }).select("id").single();
      if(error) throw error;
      return json({ok:true,inquiryId:data.id,message:"Your inquiry has been received. The academy will contact you."},201,origin);
    }

    if(path.startsWith("/api/student/")) {
      const guard=requireRole(c,["student"]); if(guard) return json({error:"Student account required."},403,origin);
      if(path==="/api/student/dashboard"&&method==="GET") return json(await studentDashboard(c),200,origin);
      if(path==="/api/student/class"&&method==="GET") return json(await studentClass(c),200,origin);
      if(path==="/api/student/typing-practice"&&method==="GET") return json(await studentTypingPractice(c),200,origin);
      if(path==="/api/student/typing-practice/session"&&method==="POST") {
        const eligibility=await getTypingEligibility(c);
        if(!eligibility.eligibility.canStartActiveSession) return fail(eligibility.eligibility.reason,409,origin);
        const sessionId=crypto.randomUUID();
        const nonce=await typingNonce(sessionId,c.user.id);
        const batch=eligibility.batch;
        const startMin=minutes(batch.start_time);
        const startAt=new Date(`${eligibility.pkt.dateStr}T${String(Math.floor(startMin/60)).padStart(2,"0")}:${String(startMin%60).padStart(2,"0")}:00+05:00`).toISOString();
        const endMin=startMin+20;
        const endAt=new Date(`${eligibility.pkt.dateStr}T${String(Math.floor(endMin/60)).padStart(2,"0")}:${String(endMin%60).padStart(2,"0")}:00+05:00`).toISOString();
        const {data:session,error}=await admin.from("typing_sessions").insert({
          id:sessionId,student_id:c.user.id,instructional_date:eligibility.pkt.dateStr,
          language:eligibility.eligibility.language,slot_start_at:startAt,slot_end_at:endAt,
          started_at:new Date().toISOString(),active_seconds:0,official_wpm:0,official_accuracy:0,
          status:"in_progress",disconnect_count:0,disconnect_total_seconds:0,
          integrity_flags:{telemetry_version:1},server_session_nonce_hash:await textHash(nonce),
        }).select("id,language,instructional_date,started_at,slot_end_at").single();
        if(error) throw error;
        return json({sessionId:session.id,nonce,language:session.language,slotEndAt:session.slot_end_at},201,origin);
      }
      if(path==="/api/student/typing-practice/telemetry"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const sessionId=String(body.sessionId??"");
        const nonce=String(body.nonce??"");
        const sequenceNo=Number(body.sequenceNo);
        const {data:session}=await admin.from("typing_sessions").select("*").eq("id",sessionId).eq("student_id",c.user.id).eq("status","in_progress").maybeSingle();
        if(!session) return fail("Active typing session not found.",404,origin);
        const expectedNonce=await typingNonce(session.id,c.user.id);
        if(nonce!==expectedNonce||session.server_session_nonce_hash!==await textHash(nonce)) return fail("Typing session security token is invalid.",403,origin);
        if(!Number.isSafeInteger(sequenceNo)||sequenceNo<1) return fail("Invalid telemetry sequence.",400,origin);
        const {data:last}=await admin.from("typing_telemetry_batches").select("sequence_no").eq("typing_session_id",session.id).order("sequence_no",{ascending:false}).limit(1).maybeSingle();
        if(sequenceNo!==Number(last?.sequence_no??0)+1) return fail("Telemetry sequence is out of order. Please reconnect and resume the session.",409,origin);
        const eventType=String(body.eventType??"heartbeat");
        if(!["heartbeat","disconnect"].includes(eventType)) return fail("Unsupported typing telemetry event.",400,origin);
        const visible=body.documentVisible===true&&body.focused===true;
        const activeMs=eventType==="heartbeat"&&visible?Math.min(10000,Math.max(0,Number(body.activeMs)||0)):0;
        const durationSeconds=eventType==="disconnect"?Math.min(600,Math.max(0,Number(body.durationSeconds)||0)):0;
        const typedDelta=eventType==="heartbeat"?String(body.typedDelta??"").slice(0,2000):"";
        const payload={eventType,typedDelta,activeMs,durationSeconds,documentVisible:body.documentVisible===true,focused:body.focused===true};
        const payloadHash=await textHash(JSON.stringify(payload));
        const signature=await hmacHex(`${session.id}|${sequenceNo}|${payloadHash}|${nonce}`);
        const {error:insertError}=await admin.from("typing_telemetry_batches").insert({
          typing_session_id:session.id,sequence_no:sequenceNo,payload,payload_hash:payloadHash,
          signature,focus_state_valid:visible,
        });
        if(insertError) throw insertError;
        if(eventType==="disconnect") {
          await admin.from("typing_sessions").update({
            disconnect_count:Number(session.disconnect_count??0)+1,
            disconnect_total_seconds:Number(session.disconnect_total_seconds??0)+durationSeconds,
          }).eq("id",session.id);
        }
        return json({ok:true,nextSequence:sequenceNo+1},201,origin);
      }
      if(path==="/api/student/typing-practice/submit"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const sessionId=String(body.sessionId??"");
        const nonce=String(body.nonce??"");
        const {data:session}=await admin.from("typing_sessions").select("*").eq("id",sessionId).eq("student_id",c.user.id).eq("status","in_progress").maybeSingle();
        if(!session) return fail("Active typing session not found.",404,origin);
        if(nonce!==await typingNonce(session.id,c.user.id)||session.server_session_nonce_hash!==await textHash(nonce)) return fail("Typing session security token is invalid.",403,origin);
        const {data:batches,error:batchError}=await admin.from("typing_telemetry_batches").select("*").eq("typing_session_id",session.id).order("sequence_no");
        if(batchError) throw batchError;
        let expectedSeq=1,typedText="",activeMs=0,disconnectCount=0,disconnectSeconds=0;
        for(const batch of batches??[]) {
          const payload=batch.payload??{};
          const hash=await textHash(JSON.stringify(payload));
          const sig=await hmacHex(`${session.id}|${batch.sequence_no}|${hash}|${nonce}`);
          if(Number(batch.sequence_no)!==expectedSeq++||hash!==batch.payload_hash||sig!==batch.signature) return fail("Typing telemetry integrity verification failed.",409,origin);
          if(payload.eventType==="heartbeat"&&batch.focus_state_valid) {
            typedText+=String(payload.typedDelta??"");
            activeMs+=Math.min(10000,Math.max(0,Number(payload.activeMs)||0));
          }
          if(payload.eventType==="disconnect") { disconnectCount++; disconnectSeconds+=Math.max(0,Number(payload.durationSeconds)||0); }
        }
        const now=Date.now();
        const slotEnd=new Date(session.slot_end_at).getTime();
        const elapsed=Math.max(0,Math.min(now,slotEnd)-new Date(session.started_at).getTime());
        const activeSeconds=Math.min(Math.floor(activeMs/1000),Math.floor(elapsed/1000));
        const target=session.language==="en"?englishPassage:urduPassage;
        const targetChars=[...target],typedChars=[...typedText];
        let correct=0;
        for(let i=0;i<typedChars.length;i++) if(typedChars[i]===targetChars[i]) correct++;
        const accuracyPct=typedChars.length?Number((correct/typedChars.length*100).toFixed(2)):0;
        const wpm=activeSeconds>0?Number(((correct/5)/(activeSeconds/60)).toFixed(2)):0;
        const qualified=activeSeconds>=720&&disconnectCount<=2&&disconnectSeconds<=30;
        const flags={telemetryVerified:true,sequenceCount:batches?.length??0,disconnectLimitExceeded:disconnectCount>2,disconnectDurationExceeded:disconnectSeconds>30,underMinimumActiveTime:activeSeconds<720};
        const {data:updated,error:updateError}=await admin.from("typing_sessions").update({
          completed_at:new Date().toISOString(),active_seconds:activeSeconds,official_wpm:wpm,
          official_accuracy:accuracyPct,status:"completed",disconnect_count:disconnectCount,
          disconnect_total_seconds:disconnectSeconds,integrity_flags:flags,
        }).eq("id",session.id).select("*").single();
        if(updateError) throw updateError;
        return json({session:{id:updated.id,wpm:Number(updated.official_wpm),accuracyPct:Number(updated.official_accuracy),activeSeconds:updated.active_seconds,disconnectCount:updated.disconnect_count,disconnectTotalSeconds:updated.disconnect_total_seconds,qualified}},200,origin);
      }

      if(path==="/api/student/daily-test"&&method==="GET") return json(await studentDailyTest(c),200,origin);
      if(path==="/api/student/daily-test/start"&&method==="POST") {
        const batch=await getBatch(c);
        if(!batch) return fail("Student has no assigned batch.",403,origin);
        const now=pktParts();
        if(now.weekday===0||now.weekday===6) return fail("Daily tests are not scheduled on weekends.",409,origin);
        const {data:holiday}=await admin.from("academy_holidays").select("id").eq("holiday_date",now.dateStr).eq("is_active",true).maybeSingle();
        if(holiday) return fail("Daily tests are not scheduled on academy holidays.",409,origin);
        const {data:test}=await admin.from("daily_tests").select("*").eq("batch_id",batch.id).eq("scheduled_for_date",now.dateStr).in("status",["scheduled","active"]).maybeSingle();
        if(!test) return fail("No active Daily Lecture Test is scheduled for this batch today.",404,origin);
        const nowMs=Date.now(),startMs=new Date(test.window_start_at).getTime(),endMs=new Date(test.window_end_at).getTime();
        if(nowMs<startMs||nowMs>=endMs) return fail("The 25-minute test window is not currently open.",409,origin);
        if(test.status==="scheduled") await admin.from("daily_tests").update({status:"active"}).eq("id",test.id);
        const {data:existing}=await admin.from("daily_test_attempts").select("*").eq("daily_test_id",test.id).eq("student_id",c.user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
        if(existing) return fail(existing.status==="in_progress"?"A test attempt is already active.":"This test has already been submitted.",409,origin);
        const {data:questions}=await admin.from("daily_test_questions").select("id").eq("daily_test_id",test.id).order("question_number");
        if(!questions||questions.length!==Number(test.question_count)) return fail("The test is not ready. Please contact the batch administrator.",409,origin);
        const order=questions.map((_:any,i:number)=>i);
        for(let i=order.length-1;i>0;i--){const rand=new Uint32Array(1);crypto.getRandomValues(rand);const j=rand[0]%(i+1);[order[i],order[j]]=[order[j],order[i]];}
        const hardDeadline=new Date(Math.min(nowMs+Number(test.duration_minutes)*60000,endMs)).toISOString();
        const {data:attempt,error}=await admin.from("daily_test_attempts").insert({
          daily_test_id:test.id,student_id:c.user.id,started_at:new Date().toISOString(),hard_deadline:hardDeadline,
          total_questions:questions.length,status:"in_progress",disconnect_count:0,disconnect_total_seconds:0,
          tab_away_count:0,integrity_flags:{questionOrder:order,telemetryVersion:1},rank_eligible:true,
        }).select("id,started_at,hard_deadline").single();
        if(error) throw error;
        return json({ok:true,attemptId:attempt.id},201,origin);
      }
      if(path==="/api/student/daily-test/telemetry"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const attemptId=String(body.attemptId??"");
        const sequenceNo=Number(body.sequenceNo);
        const eventType=String(body.eventType??"");
        const durationSeconds=eventType==="disconnect"?Math.max(0,Math.min(600,Number(body.durationSeconds)||0)):0;
        if(!["tab_away","disconnect"].includes(eventType)||!Number.isSafeInteger(sequenceNo)||sequenceNo<1) return fail("Invalid test telemetry event.",400,origin);
        const {data:attempt}=await admin.from("daily_test_attempts").select("*").eq("id",attemptId).eq("student_id",c.user.id).eq("status","in_progress").maybeSingle();
        if(!attempt) return fail("Active test attempt not found.",404,origin);
        if(Date.now()>new Date(attempt.hard_deadline).getTime()+5000) return fail("The test deadline has passed.",409,origin);
        const {data:last}=await admin.from("daily_test_telemetry").select("sequence_no").eq("attempt_id",attemptId).order("sequence_no",{ascending:false}).limit(1).maybeSingle();
        if(sequenceNo!==Number(last?.sequence_no??0)+1) return fail("Test telemetry sequence is out of order.",409,origin);
        const payloadHash=await textHash(`${attemptId}|${sequenceNo}|${eventType}|${durationSeconds}`);
        const signature=await hmacHex(`${attemptId}|${sequenceNo}|${payloadHash}`);
        const {error}=await admin.from("daily_test_telemetry").insert({attempt_id:attemptId,sequence_no:sequenceNo,event_type:eventType,duration_seconds:durationSeconds,payload_hash:payloadHash,signature});
        if(error) throw error;
        return json({ok:true,nextSequence:sequenceNo+1},201,origin);
      }
      if(path==="/api/student/daily-test/submit"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const testId=String(body.testId??"");
        const {data:attempt}=await admin.from("daily_test_attempts").select("*").eq("daily_test_id",testId).eq("student_id",c.user.id).eq("status","in_progress").order("created_at",{ascending:false}).limit(1).maybeSingle();
        if(!attempt) return fail("Active test attempt not found.",404,origin);
        if(Date.now()>new Date(attempt.hard_deadline).getTime()+5000) {
          await admin.from("daily_test_attempts").update({status:"expired",submitted_at:new Date().toISOString(),rank_eligible:false,integrity_flags:{...(attempt.integrity_flags??{}),expiredByServer:true}}).eq("id",attempt.id);
          return fail("The server-controlled test deadline has passed; this attempt was closed.",409,origin);
        }
        const {data:events}=await admin.from("daily_test_telemetry").select("*").eq("attempt_id",attempt.id).order("sequence_no");
        let expected=1,disconnectCount=0,disconnectSeconds=0,tabAwayCount=0;
        for(const event of events??[]) {
          const hash=await textHash(`${attempt.id}|${event.sequence_no}|${event.event_type}|${event.duration_seconds}`);
          const signature=await hmacHex(`${attempt.id}|${event.sequence_no}|${hash}`);
          if(Number(event.sequence_no)!==expected++||hash!==event.payload_hash||signature!==event.signature) return fail("Test integrity telemetry verification failed.",409,origin);
          if(event.event_type==="disconnect"){disconnectCount++;disconnectSeconds+=Number(event.duration_seconds??0);}
          if(event.event_type==="tab_away")tabAwayCount++;
        }
        const {data:questions}=await admin.from("daily_test_questions").select("*").eq("daily_test_id",testId).order("question_number");
        const answers=Array.isArray(body.answers)?body.answers:[];
        let correctCount=0,earned=0,total=0;
        const responseRows=[];
        for(let i=0;i<(questions??[]).length;i++) {
          const q=questions[i];
          const {data:opts}=await admin.from("daily_test_options").select("id,sort_order").eq("question_id",q.id).order("sort_order");
          const {data:key}=await admin.from("daily_test_answer_keys").select("correct_option_id").eq("question_id",q.id).maybeSingle();
          const selectedIndex=Number(answers[i]);
          const selected=Number.isInteger(selectedIndex)&&selectedIndex>=0?(opts??[])[selectedIndex]:null;
          const isCorrect=Boolean(selected&&selected.id===key?.correct_option_id);
          const points=Number(q.points??1);
          total+=points;
          if(isCorrect){correctCount++;earned+=points;}
          responseRows.push({attempt_id:attempt.id,question_id:q.id,selected_option_id:selected?.id??null,is_correct:isCorrect,awarded_points:isCorrect?points:0});
        }
        if(responseRows.length) {
          const {error:responseError}=await admin.from("daily_test_responses").insert(responseRows);
          if(responseError) throw responseError;
        }
        const scorePct=total?Number((earned/total*100).toFixed(2)):0;
        const rankEligible=disconnectCount<=2&&disconnectSeconds<=30;
        const flags:any={telemetryVerified:true,telemetryEvents:events?.length??0};
        if(disconnectCount>2)flags.pushDisconnectLimitExceeded=true;
        if(disconnectSeconds>30)flags.disconnectDurationExceeded=true;
        if(tabAwayCount>0)flags.tabAwayEvents=tabAwayCount;
        const {data:updated,error:updateError}=await admin.from("daily_test_attempts").update({
          submitted_at:new Date().toISOString(),score_percent:scorePct,correct_count:correctCount,total_questions:(questions??[]).length,
          status:"submitted",disconnect_count:disconnectCount,disconnect_total_seconds:disconnectSeconds,
          tab_away_count:tabAwayCount,integrity_flags:flags,rank_eligible:rankEligible,
        }).eq("id",attempt.id).select("*").single();
        if(updateError) throw updateError;
        return json({ok:true,scorePct,correctCount,totalQuestions:(questions??[]).length,rankEligible},200,origin);
      }

      if(path==="/api/student/learning"&&method==="GET") return json(await studentLearning(c),200,origin);
      if(path==="/api/student/diary"&&method==="GET") return json(await studentDiary(c),200,origin);
      if(path==="/api/student/performance"&&method==="GET") {
        const {data:snapshots}=await admin.from("ranking_snapshots").select("*").eq("period_kind","course_cycle").order("computed_at",{ascending:false}).limit(500);
        const latestByStudent=new Map<string,any>();
        for(const row of snapshots??[]) if(!latestByStudent.has(row.student_id)) latestByStudent.set(row.student_id,row);
        const ranked=[];
        for(const [studentId,row] of latestByStudent) {
          const {data:p}=await admin.from("profiles").select("full_name,student_code,assigned_batch_id").eq("id",studentId).eq("role","student").eq("account_status","active").maybeSingle();
          if(!p) continue;
          const {data:b}=p.assigned_batch_id?await admin.from("batches").select("sort_order").eq("id",p.assigned_batch_id).maybeSingle():{data:null};
          const {data:badge}=await admin.from("student_badges").select("tier").eq("student_id",studentId).eq("badge_kind","overall_mastery").order("created_at",{ascending:false}).limit(1).maybeSingle();
          ranked.push({studentId,fullName:p.full_name,batchId:b?uiBatchId(b.sort_order):"",compositeScore:Number(row.composite_score??0),masteryBadge:badge?.tier??"None",snapshot:row});
        }
        ranked.sort((a:any,b:any)=>b.compositeScore-a.compositeScore);
        const leaderboard=ranked.map((x:any,i:number)=>({rank:i+1,studentId:x.studentId,fullName:x.fullName,batchId:x.batchId,compositeScore:x.compositeScore,masteryBadge:x.masteryBadge,isCurrentUser:x.studentId===c.user.id}));
        const myIndex=ranked.findIndex((x:any)=>x.studentId===c.user.id);
        const mySnapshot=myIndex>=0?ranked[myIndex].snapshot:null;
        const enriched=await enrichStudent(c.profile);
        const typing=Number(mySnapshot?.typing_score??0),tests=Number(mySnapshot?.tests_score??0),diary=Number(mySnapshot?.diary_score??0),attendance=Number(mySnapshot?.attendance_score??0),punctuality=Number(mySnapshot?.punctuality_score??0);
        const me={
          rank:myIndex>=0?myIndex+1:0,compositeScore:Number(mySnapshot?.composite_score??0),
          compositeBreakdown:{
            typingComponent:Number((typing*0.35).toFixed(2)),
            testsAndDiaryComponent:Number((tests*0.30+diary*0.10).toFixed(2)),
            attendanceAndPunctualityComponent:Number((attendance*0.15+punctuality*0.10).toFixed(2)),
          },
          masteryBadge:enriched.masteryBadge,englishWpm:enriched.englishWpm,urduWpm:enriched.urduWpm,
          dailyTestAvgPct:tests||enriched.dailyTestAvgPct,diaryCompletionPct:diary||enriched.diaryCompletionPct,
          attendancePct:attendance||enriched.attendancePct,
        };
        return json({me,leaderboard},200,origin);
      }
      if(path==="/api/student/portfolio"&&method==="GET") return json(await studentPortfolio(c),200,origin);
      if(path==="/api/student/fees"&&method==="GET") return json(await studentFees(c),200,origin);
      if(path==="/api/student/attendance"&&method==="GET") return json(await studentAttendance(c),200,origin);
      if(path==="/api/student/typing-course"&&method==="GET") {
        const [roundsRes,attemptsRes]=await Promise.all([
          admin.from("typing_course_rounds").select("*").order("round_number"),
          admin.from("typing_course_attempts").select("*").eq("student_id",c.user.id).order("created_at",{ascending:false}),
        ]);
        const rounds=roundsRes.data??[];
        const attempts=attemptsRes.data??[];
        const completed=attempts.filter((x:any)=>x.passed).map((x:any)=>Number(rounds.find((r:any)=>r.id===x.round_id)?.round_number)).filter(Boolean);
        const result=[];
        for(let n=1;n<=10;n++) {
          const round=rounds.find((r:any)=>r.round_number===n);
          const {data:questions}=round?await admin.from("typing_course_questions").select("id,question_number,question_type,prompt_en,prompt_ur,options_json,points").eq("round_id",round.id).eq("is_active",true).order("question_number"):{data:[]};
          result.push({
            roundNumber:n,title:round?.title_en??`Round ${n}`,language:"en",
            questionCount:(questions??[]).length,completed:completed.includes(n),
            unlocked:n===1||completed.includes(n-1),
            tasks:(questions??[]).map((q:any)=>({
              id:q.id,taskNumber:q.question_number,
              type:q.question_type==="mcq"?"mcq":q.question_type==="typing_drill"?"typing_drill":q.question_type==="long_typed"?"long_typed":"short_typed",
              prompt:q.prompt_en,promptUr:q.prompt_ur??"",options:Array.isArray(q.options_json)?q.options_json:(q.options_json?.options??[]),
              drillText:q.options_json?.drillText??q.options_json?.drill_text??"",
            })),
          });
        }
        return json({student:await enrichStudent(c.profile),rounds:result,completedRounds:completed},200,origin);
      }
      if(path==="/api/student/typing-course/complete"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const roundNumber=Number(body.roundNumber);
        if(!Number.isInteger(roundNumber)||roundNumber<1||roundNumber>10) return fail("Choose a valid course round.",400,origin);
        const {data:round}=await admin.from("typing_course_rounds").select("*").eq("round_number",roundNumber).eq("is_active",true).maybeSingle();
        if(!round) return fail("This course round is not available yet. Ask an academy admin to publish its questions.",404,origin);
        if(roundNumber>1) {
          const {data:previous}=await admin.from("typing_course_rounds").select("id").eq("round_number",roundNumber-1).maybeSingle();
          if(!previous) return fail("The previous round is not configured.",409,origin);
          const {data:passed}=await admin.from("typing_course_attempts").select("id").eq("student_id",c.user.id).eq("round_id",previous.id).eq("passed",true).limit(1).maybeSingle();
          if(!passed) return fail("Pass the previous round before attempting this one.",403,origin);
        }
        const {data:questions,error:questionError}=await admin.from("typing_course_questions").select("id,question_number,question_type,points").eq("round_id",round.id).eq("is_active",true).order("question_number");
        if(questionError) throw questionError;
        if((questions??[]).length!==10) return fail("Each course round must contain exactly 10 active questions before students can submit it.",409,origin);
        const submitted=Array.isArray(body.responses)?body.responses:[];
        if(submitted.length!==10) return fail("Answer all 10 questions before submitting the round.",400,origin);
        const responseMap=new Map<string,any>();
        for(const response of submitted) {
          const id=String(response.taskId??"");
          if(!id||responseMap.has(id)) return fail("The submitted answer list is invalid.",400,origin);
          if(String(response.answerText??"").length>10000) return fail("A typed answer is too long.",400,origin);
          responseMap.set(id,response);
        }
        const questionIds=(questions??[]).map((q:any)=>q.id);
        if(questionIds.some((id:string)=>!responseMap.has(id))||[...responseMap.keys()].some((id:string)=>!questionIds.includes(id))) return fail("Answers do not match the published questions for this round.",400,origin);
        const {data:keys,error:keyError}=await admin.from("typing_course_answer_keys").select("question_id,answer_key_json").in("question_id",questionIds);
        if(keyError) throw keyError;
        const keyMap=new Map((keys??[]).map((x:any)=>[x.question_id,x.answer_key_json??{}]));
        if(keyMap.size!==10) return fail("The answer key for this round is incomplete. Contact the academy admin.",409,origin);
        const normalize=(value:any)=>String(value??"").normalize("NFKC").toLocaleLowerCase().replace(/\\s+/g," ").trim();
        let totalPoints=0,earnedPoints=0;
        const graded=[];
        for(const q of questions??[]) {
          const response=responseMap.get(q.id);
          const key:any=keyMap.get(q.id)??{};
          const points=Math.max(0,Number(q.points??0));
          totalPoints+=points;
          let correct=false;
          if(q.question_type==="mcq") {
            const expected=Number(key.correctIndex??key.correct_index??key.answerIndex??key.correctOptionIndex);
            correct=Number.isInteger(expected)&&Number(response.selectedIndex)===expected;
          } else {
            const answer=normalize(response.answerText);
            const acceptedRaw=key.acceptedAnswers??key.accepted_answers??key.correctAnswers??key.correct_answers??[key.correctAnswer??key.correct_answer??key.answer??key.expectedText??key.expected_text].filter(Boolean);
            const accepted=Array.isArray(acceptedRaw)?acceptedRaw.map(normalize):[normalize(acceptedRaw)];
            const keywords=Array.isArray(key.keywords)?key.keywords.map(normalize).filter(Boolean):[];
            correct=!!answer&&(accepted.includes(answer)||(keywords.length>0&&keywords.every((word:string)=>answer.includes(word))));
          }
          if(correct) earnedPoints+=points;
          graded.push({attempt_id:"",question_id:q.id,response_json:{selectedIndex:response.selectedIndex??null,answerText:String(response.answerText??"")},awarded_points:correct?points:0,is_correct:correct,graded_at:new Date().toISOString()});
        }
        if(totalPoints<=0) return fail("Round questions must have positive total points.",409,origin);
        const scorePct=Number(((earnedPoints/totalPoints)*100).toFixed(2));
        const passed=scorePct>=Number(round.pass_percent??70);
        const now=new Date().toISOString();
        const attemptId=crypto.randomUUID();
        const {error:attemptError}=await admin.from("typing_course_attempts").insert({
          id:attemptId,student_id:c.user.id,round_id:round.id,started_at:now,submitted_at:now,
          score_percent:scorePct,status:"submitted",passed,integrity_flags:[],
        });
        if(attemptError) throw attemptError;
        const rows=graded.map((x:any)=>({...x,attempt_id:attemptId}));
        const {error:responsesError}=await admin.from("typing_course_responses").insert(rows);
        if(responsesError) {
          await admin.from("typing_course_attempts").update({status:"invalidated",passed:false,integrity_flags:["response_persistence_failed"]}).eq("id",attemptId);
          throw responsesError;
        }
        await logAudit(c,"typing_course.round_submitted","typing_course_attempts",attemptId,c.profile.assigned_batch_id,null,{roundNumber,scorePct,passed});
        return json({attemptId,roundNumber,scorePct,passed,passPercent:Number(round.pass_percent??70)},201,origin);
      }
      if(path==="/api/student/diary"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const summary=String(body.summary??"").trim();
        if(!summary||summary.length>2000) return fail("Write a short diary reflection (up to 2,000 characters).",400,origin);
        const now=pktParts();
        const batch=await getBatch(c);
        if(!batch) return fail("Student has no assigned batch.",403,origin);
        if(now.weekday===0||now.weekday===6) return fail("Diary submission is not required on weekends.",409,origin);
        const {data:holiday}=await admin.from("academy_holidays").select("id").eq("holiday_date",now.dateStr).eq("is_active",true).maybeSingle();
        if(holiday) return fail("Diary submission is not required on academy holidays.",409,origin);
        const {data:attendance}=await admin.from("attendance_records").select("status").eq("student_id",c.user.id).eq("instructional_date",now.dateStr).maybeSingle();
        if(attendance&&["absent","leave"].includes(attendance.status)) return fail("No diary backlog is created for absent or approved-leave days.",409,origin);
        const mediaId=String(body.mediaObjectId??"");
        const {data:media}=await admin.from("media_objects").select("*").eq("id",mediaId).eq("owner_id",c.user.id).eq("purpose","daily_diary_image").eq("processing_status","ready").maybeSingle();
        if(!media||media.mime_type!=="image/webp"||Number(media.file_size_bytes)>1572864) return fail("Upload a valid compressed diary WebP image (maximum 1.5 MB).",400,origin);
        const {data:existing}=await admin.from("daily_diary_entries").select("*").eq("student_id",c.user.id).eq("instructional_date",now.dateStr).maybeSingle();
        if(existing&&existing.status!=="needs_revision") return fail("Today's diary has already been submitted.",409,origin);
        const payload={student_id:c.user.id,instructional_date:now.dateStr,summary,media_object_id:media.id,status:"submitted",submitted_at:new Date().toISOString()};
        const {data:entry,error}=await admin.from("daily_diary_entries").upsert(payload,{onConflict:"student_id,instructional_date"}).select("*").single();
        if(error) throw error;
        return json({entry:{id:entry.id,dateStr:entry.instructional_date,reviewStatus:"Submitted",mediaObjectId:entry.media_object_id}},201,origin);
      }
      if(path==="/api/student/portfolio"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const title=String(body.title??"").trim();
        if(!title) return fail("Portfolio title is required.",400,origin);
        const course=await courseFromUi(String(body.courseId??""));
        if(!course) return fail("Select a valid course.",400,origin);
        const {data:enrollment}=await admin.from("student_enrollments").select("id").eq("student_id",c.user.id).eq("course_id",course.id).eq("status","active").maybeSingle();
        if(!enrollment) return fail("You are not enrolled in this course.",403,origin);
        const itemType=String(body.itemType??"");
        let mediaId=null,externalUrl=null;
        if(itemType==="external_link") {
          externalUrl=String(body.externalUrl??"").trim();
          if(!externalUrl.startsWith("https://")) return fail("Portfolio links must use HTTPS.",400,origin);
        } else if(itemType==="image"||itemType==="document") {
          mediaId=String(body.mediaObjectId??"");
          const purpose=itemType==="image"?"portfolio_image":"portfolio_document";
          const {data:media}=await admin.from("media_objects").select("*").eq("id",mediaId).eq("owner_id",c.user.id).eq("purpose",purpose).eq("processing_status","ready").maybeSingle();
          if(!media) return fail("Upload a valid portfolio file through secure R2 storage first.",400,origin);
          if(itemType==="image"&&(media.mime_type!=="image/webp"||Number(media.file_size_bytes)>5242880)) return fail("Portfolio images must be compressed WebP files up to 5 MB.",400,origin);
          if(itemType==="document"&&media.mime_type!=="application/pdf") return fail("Portfolio documents must be PDF files.",400,origin);
        } else return fail("Unsupported portfolio item type.",400,origin);
        const consent=Boolean(body.consentToShowcase);
        const {data:item,error}=await admin.from("portfolio_items").insert({
          student_id:c.user.id,course_id:course.id,title,description:String(body.description??""),
          item_type:itemType,media_object_id:mediaId,external_url:externalUrl,
          visibility:"private",consent_status:"pending",consent_recorded_at:consent?new Date().toISOString():null,status:"published",
        }).select("*").single();
        if(error) throw error;
        return json({item:{id:item.id,title:item.title,mediaObjectId:item.media_object_id,consentToShowcase:consent,adminShowcaseStatus:consent?"Pending Review":"Private"}},201,origin);
      }
      const consentMatch=path.match(/^\/api\/student\/portfolio\/([^/]+)\/consent$/);
      if(consentMatch&&method==="PATCH") {
        const body=await req.json().catch(()=>({}));
        const {data:item}=await admin.from("portfolio_items").select("*").eq("id",consentMatch[1]).eq("student_id",c.user.id).maybeSingle();
        if(!item) return fail("Portfolio item not found.",404,origin);
        const consent=Boolean(body.consent);
        const {data:updated,error}=await admin.from("portfolio_items").update({
          consent_status:consent?"pending":"revoked",consent_recorded_at:consent?new Date().toISOString():null,
          visibility:"private",approved_by:null,approved_at:null,
        }).eq("id",item.id).select("*").single();
        if(error) throw error;
        return json({item:updated},200,origin);
      }
      const studentCertificatePdfMatch=path.match(/^\/api\/student\/certificates\/([^/]+)\/pdf$/);
      if(studentCertificatePdfMatch&&method==="GET") {
        const {data:cert}=await admin.from("certificates").select("*").eq("id",studentCertificatePdfMatch[1]).eq("student_id",c.user.id).maybeSingle();
        if(!cert) return fail("Certificate not found.",404,origin);
        const {data:student}=await admin.from("profiles").select("full_name,student_code").eq("id",c.user.id).single();
        const code=(await hmacHex("certificate:"+cert.id)).slice(0,32).toUpperCase();
        return pdfResponse(["THE INSPIRE BUSINESS ACADEMY","CERTIFICATE OF ACHIEVEMENT","This certifies that "+student.full_name,"Roll No: "+student.student_code,"has successfully completed: "+cert.credential_title,"Issue Date: "+cert.issue_date,"Verification Code: "+code,"Status: "+cert.status,"Signed: "+cert.signatory_name,cert.signatory_role??""],"iba-certificate-"+cert.id+".pdf",origin);
      }
      return fail("This student API operation is not implemented yet.",501,origin);
    }

    if(path.startsWith("/api/admin/")) {
      const guard=requireRole(c,["super_admin","batch_admin"]); if(guard) return json({error:"Administrator account required."},403,origin);
      if(path==="/api/admin/schedule-mode"&&method==="POST") {
        if(c.profile.role!=="super_admin") return fail("Only Super Admin can change the schedule preview mode.",403,origin);
        const body=await req.json().catch(()=>({}));
        const allowed=["live_pkt","batch1_typing_open","batch1_typing_late","batch1_test_open","batch4_maghrib","post_7pm_keys_released"];
        const mode=String(body.mode??"");
        if(!allowed.includes(mode)) return fail("Choose a valid schedule preview mode.",400,origin);
        const before=await admin.from("academy_settings").select("*").eq("setting_key","schedule_mode").maybeSingle();
        const {data:after,error}=await admin.from("academy_settings").upsert({
          setting_key:"schedule_mode",setting_value:{mode},updated_by:c.user.id,updated_at:new Date().toISOString(),
        }).select("*").single();
        if(error) throw error;
        await logAudit(c,"schedule_mode.updated","academy_settings","schedule_mode",null,before.data,after);
        return json({scheduleMode:mode},200,origin);
      }
      if(path==="/api/admin/dashboard"&&method==="GET") return json(await adminDashboard(c),200,origin);
      if(path==="/api/admin/students"&&method==="GET") return json(await adminStudents(c,url),200,origin);
      if(path==="/api/admin/students"&&method==="POST") {
        const result=await createStudent(c,await req.json().catch(()=>({})));
        return json(result,201,origin);
      }
      const resetMatch=path.match(new RegExp("^/api/admin/students/([^/]+)/reset-link$"));
      if(resetMatch&&method==="POST") {
        const {data:target}=await admin.from("profiles").select("*").eq("id",resetMatch[1]).eq("role","student").maybeSingle();
        if(!target||!batchAllowed(c,target.assigned_batch_id)) return fail("Student not found in your assigned scope.",404,origin);
        const activationPath=await createActivation(target.id,"student",c.user.id);
        await logAudit(c,"student.activation_link.created","profiles",target.id,target.assigned_batch_id,null,{activationIssued:true});
        return json({activationPath},200,origin);
      }
      const studentMatch=path.match(new RegExp("^/api/admin/students/([^/]+)$"));
      if(studentMatch&&method==="PATCH") {
        const body=await req.json().catch(()=>({}));
        const {data:before}=await admin.from("profiles").select("*").eq("id",studentMatch[1]).eq("role","student").maybeSingle();
        if(!before||!batchAllowed(c,before.assigned_batch_id)) return fail("Student not found in your assigned scope.",404,origin);
        const patch:any={updated_by:c.user.id};
        if(body.fullName!==undefined) patch.full_name=String(body.fullName).trim();
        if(body.fatherName!==undefined) patch.father_name=String(body.fatherName).trim()||null;
        if(body.studentPhone!==undefined) patch.phone=String(body.studentPhone).trim()||null;
        if(body.guardianPhone!==undefined) patch.father_phone=String(body.guardianPhone).trim()||null;
        if(body.status!==undefined) patch.account_status=body.status==="active"?"active":"inactive";
        if(body.courseDurationMonths!==undefined) patch.course_duration_months=body.courseDurationMonths?Number(body.courseDurationMonths):null;
        if(body.batchId!==undefined) {
          if(c.profile.role!=="super_admin") return fail("Only Super Admin can transfer a student between batches.",403,origin);
          const batch=await batchFromUi(String(body.batchId));
          if(!batch) return fail("Invalid batch selection.",400,origin);
          patch.assigned_batch_id=batch.id;
        }
        const {data:after,error:updateError}=await admin.from("profiles").update(patch).eq("id",before.id).select("*").single();
        if(updateError) throw updateError;
        if(Array.isArray(body.enrolledCourses)) {
          await admin.from("student_enrollments").update({status:"inactive",end_date:pktParts().dateStr}).eq("student_id",before.id).eq("status","active");
          const rows:any[]=[];
          for(const item of body.enrolledCourses) {
            const course=await courseFromUi(String(item)); if(!course) continue;
            if(course.slug==="ms-office") {
              for(const moduleName of (Array.isArray(body.msOfficeModules)?body.msOfficeModules:[])) {
                const slug=String(moduleName).toLowerCase().replace(/\\s+/g,"-");
                const {data:m}=await admin.from("course_modules").select("id").eq("course_id",course.id).eq("slug",slug).maybeSingle();
                if(m) rows.push({student_id:before.id,course_id:course.id,module_id:m.id,start_date:pktParts().dateStr,status:"active",assigned_by:c.user.id});
              }
            } else rows.push({student_id:before.id,course_id:course.id,start_date:pktParts().dateStr,status:"active",assigned_by:c.user.id});
          }
          if(rows.length) { const {error}=await admin.from("student_enrollments").insert(rows); if(error) throw error; }
        }
        if(body.status!==undefined) await admin.auth.admin.updateUserById(before.id,{ban_duration:body.status==="active"?"none":"876000h"});
        await logAudit(c,"student.updated","profiles",before.id,after.assigned_batch_id,before,after);
        return json({student:await enrichStudent(after)},200,origin);
      }
      if(path==="/api/admin/batch-admins"&&method==="POST") {
        const result=await createBatchAdmin(c,await req.json().catch(()=>({})));
        return json(result,201,origin);
      }
      const batchAdminMatch=path.match(new RegExp("^/api/admin/batch-admins/([^/]+)$"));
      if(batchAdminMatch&&method==="PATCH") {
        if(c.profile.role!=="super_admin") return fail("Only Super Admin can manage Batch Admin accounts.",403,origin);
        const body=await req.json().catch(()=>({}));
        const {data:before}=await admin.from("profiles").select("*").eq("id",batchAdminMatch[1]).eq("role","batch_admin").maybeSingle();
        if(!before) return fail("Batch Admin account not found.",404,origin);
        const patch:any={updated_by:c.user.id};
        if(body.fullName!==undefined) patch.full_name=String(body.fullName).trim();
        if(body.phone!==undefined) patch.phone=String(body.phone).trim()||null;
        if(body.status!==undefined) patch.account_status=body.status==="active"?"active":"inactive";
        if(body.batchScope!==undefined) {
          const batch=await batchFromUi(String(body.batchScope)); if(!batch) return fail("Invalid batch scope.",400,origin);
          patch.assigned_batch_id=batch.id;
        }
        const {data:after,error}=await admin.from("profiles").update(patch).eq("id",before.id).select("*").single();
        if(error) throw error;
        if(body.status!==undefined) await admin.auth.admin.updateUserById(before.id,{ban_duration:body.status==="active"?"none":"876000h"});
        const {data:batch}=await admin.from("batches").select("sort_order").eq("id",after.assigned_batch_id).maybeSingle();
        await logAudit(c,"batch_admin.updated","profiles",before.id,after.assigned_batch_id,before,after);
        return json({batchAdmin:{id:after.id,fullName:after.full_name,phone:after.phone,batchScope:batch?uiBatchId(batch.sort_order):null,status:after.account_status}},200,origin);
      }
      const inquiryMatch=path.match(new RegExp("^/api/admin/inquiries/([^/]+)$"));
      if(inquiryMatch&&method==="PATCH") {
        const body=await req.json().catch(()=>({}));
        const {data:before}=await admin.from("inquiries").select("*").eq("id",inquiryMatch[1]).maybeSingle();
        if(!before) return fail("Inquiry not found.",404,origin);
        if(c.profile.role==="batch_admin"&&before.preferred_batch_id!==c.profile.assigned_batch_id) return fail("Inquiry is outside your assigned batch.",403,origin);
        const statusMap:Record<string,string>={New:"new",Contacted:"contacted",Converted:"converted",Closed:"closed",Spam:"spam"};
        const status=statusMap[String(body.status)]??String(body.status??before.status).toLowerCase();
        const {data:after,error}=await admin.from("inquiries").update({status,internal_notes:String(body.internalNotes??before.internal_notes??""),handled_by:c.user.id}).eq("id",before.id).select("*").single();
        if(error) throw error;
        await logAudit(c,"inquiry.updated","inquiries",before.id,before.preferred_batch_id,before,after);
        return json({inquiry:after},200,origin);
      }
      if(path==="/api/admin/attendance/mark"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const dateStr=pktParts().dateStr;
        const now=pktParts();
        if(now.weekday===0||now.weekday===6) return fail("Attendance cannot be marked on a weekend.",409,origin);
        const {data:holiday}=await admin.from("academy_holidays").select("id").eq("holiday_date",dateStr).eq("is_active",true).maybeSingle();
        if(holiday) return fail("Attendance cannot be marked on an academy holiday.",409,origin);
        const entry=await saveAttendance(c,String(body.studentId??""),String(body.status??""),Number(body.lateMinutes??0),String(body.checkInPkt??""),String(body.checkOutPkt??""),String(body.adminNote??""),dateStr);
        return json({entry},201,origin);
      }
      if(path==="/api/admin/attendance/bulk"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const batch=await batchFromUi(String(body.batchId??""));
        if(!batch||!batchAllowed(c,batch.id)) return fail("You cannot access this batch.",403,origin);
        const now=pktParts(),dateStr=now.dateStr;
        if(now.weekday===0||now.weekday===6) return fail("Bulk attendance is unavailable on weekends.",409,origin);
        const {data:holiday}=await admin.from("academy_holidays").select("id").eq("holiday_date",dateStr).eq("is_active",true).maybeSingle();
        if(holiday) return fail("Bulk attendance is unavailable on academy holidays.",409,origin);
        const [students,existing]=await Promise.all([
          admin.from("profiles").select("id").eq("role","student").eq("assigned_batch_id",batch.id).eq("account_status","active"),
          admin.from("attendance_records").select("student_id").eq("batch_id",batch.id).eq("instructional_date",dateStr),
        ]);
        const marked=new Set((existing.data??[]).map((x:any)=>x.student_id));
        const rows=(students.data??[]).filter((x:any)=>!marked.has(x.id)).map((x:any)=>({student_id:x.id,batch_id:batch.id,instructional_date:dateStr,status:"present",marked_by:c.user.id,updated_by:c.user.id}));
        if(rows.length) {
          const {error}=await admin.from("attendance_records").insert(rows);
          if(error) throw error;
          await logAudit(c,"attendance.bulk_marked","attendance_records",null,batch.id,null,{dateStr,markedCount:rows.length,status:"present"});
          for(const row of rows) await recalculateAttendanceSnapshots(row.student_id,batch.id,dateStr);
        }
        return json({markedCount:rows.length,dateStr},201,origin);
      }
      if(path==="/api/admin/attendance/recalculate-preview"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const {data:entry}=await admin.from("attendance_records").select("*").eq("id",String(body.entryId??"")).maybeSingle();
        if(!entry||!batchAllowed(c,entry.batch_id)) return fail("Attendance record not found in your assigned scope.",404,origin);
        return json(await attendancePreview(entry,String(body.newStatus??"Present"),Number(body.newLateMinutes??0)),200,origin);
      }
      const attendanceMatch=path.match(new RegExp("^/api/admin/attendance/([^/]+)$"));
      if(attendanceMatch&&method==="PATCH") {
        const body=await req.json().catch(()=>({}));
        const {data:before}=await admin.from("attendance_records").select("*").eq("id",attendanceMatch[1]).maybeSingle();
        if(!before||!batchAllowed(c,before.batch_id)) return fail("Attendance record not found in your assigned scope.",404,origin);
        const dateStr=before.instructional_date;
        const updated=await saveAttendance(c,before.student_id,String(body.status??"Present"),Number(body.lateMinutes??0),String(body.checkInPkt??""),String(body.checkOutPkt??""),String(body.adminNote??""),dateStr);
        return json({entry:updated},200,origin);
      }
      if(path==="/api/admin/holidays"&&method==="POST") {
        if(c.profile.role!=="super_admin") return fail("Only Super Admin can declare academy-wide holidays.",403,origin);
        const body=await req.json().catch(()=>({}));
        const dateStr=String(body.dateStr??"");
        if(!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return fail("Enter a valid holiday date.",400,origin);
        const {data:holiday,error}=await admin.from("academy_holidays").upsert({holiday_date:dateStr,title_en:String(body.label??"Academy Holiday"),is_active:true,created_by:c.user.id},{onConflict:"holiday_date"}).select("*").single();
        if(error) throw error;
        await logAudit(c,"holiday.declared","academy_holidays",holiday.id,null,null,holiday);
        return json({holiday},201,origin);
      }
      const holidayMatch=path.match(new RegExp("^/api/admin/holidays/(\\d{4}-\\d{2}-\\d{2})$"));
      if(holidayMatch&&method==="DELETE") {
        if(c.profile.role!=="super_admin") return fail("Only Super Admin can remove academy-wide holidays.",403,origin);
        const {data:before}=await admin.from("academy_holidays").select("*").eq("holiday_date",holidayMatch[1]).maybeSingle();
        if(!before) return fail("Holiday not found.",404,origin);
        const {error}=await admin.from("academy_holidays").delete().eq("id",before.id);
        if(error) throw error;
        await logAudit(c,"holiday.removed","academy_holidays",before.id,null,before,null);
        return json({ok:true},200,origin);
      }
      if(path==="/api/admin/attendance"&&method==="GET") return json(await adminAttendance(c,url),200,origin);
      const courseMatch=path.match(new RegExp("^/api/admin/courses/([^/]+)$"));
      if(courseMatch&&method==="PATCH") {
        if(c.profile.role!=="super_admin") return fail("Only Super Admin can edit the academy-wide course catalogue.",403,origin);
        const course=await courseFromUi(courseMatch[1]);
        if(!course) return fail("Course track not found.",404,origin);
        const body=await req.json().catch(()=>({}));
        const metadata={...(course.metadata??{})};
        if(body.shortDesc!==undefined)metadata.shortDesc=String(body.shortDesc);
        if(body.overview!==undefined)metadata.overview=String(body.overview);
        if(Array.isArray(body.syllabusTopics))metadata.syllabusTopics=body.syllabusTopics.map((x:any)=>String(x).trim()).filter(Boolean);
        const {data:updated,error}=await admin.from("courses").update({
          description_en:String(body.shortDesc??course.description_en??""),
          is_active:body.published===undefined?course.is_active:Boolean(body.published),
          metadata,updated_by:c.user.id,
        }).eq("id",course.id).select("*").single();
        if(error) throw error;
        await logAudit(c,"course.updated","courses",course.id,null,course,updated);
        return json({course:{id:courseId(updated.slug),title:updated.name_en,shortDesc:updated.metadata?.shortDesc??updated.description_en,overview:updated.metadata?.overview??updated.description_en,syllabusTopics:updated.metadata?.syllabusTopics??[],published:updated.is_active}},200,origin);
      }
      if(path==="/api/admin/courses/lectures"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const course=await courseFromUi(String(body.courseId??""));
        if(!course) return fail("Select a valid course.",400,origin);
        const title=String(body.title??"").trim();
        if(title.length<3) return fail("Lecture title is required.",400,origin);
        let moduleId=null;
        if(body.submodule) {
          const slug=String(body.submodule).toLowerCase().replace(/\\s+/g,"-");
          const {data:m}=await admin.from("course_modules").select("id").eq("course_id",course.id).eq("slug",slug).maybeSingle();
          moduleId=m?.id??null;
        }
        const batches=c.profile.role==="super_admin"?(await admin.from("batches").select("id").eq("is_active",true)).data??[]:[{id:c.profile.assigned_batch_id}];
        const rows=batches.map((b:any)=>({batch_id:b.id,course_id:course.id,module_id:moduleId,instructional_date:pktParts().dateStr,title_en:title,title_ur:"",body_en:String(body.summary??""),body_ur:"",external_video_url:String(body.externalVideoUrl??"").trim()||null,status:"published",created_by:c.user.id}));
        const {data,error}=await admin.from("lectures").insert(rows).select("*");
        if(error) throw error;
        await logAudit(c,"lecture.published","lectures",data?.[0]?.id??null,c.profile.assigned_batch_id??null,null,{count:rows.length,title});
        return json({lectures:data??[]},201,origin);
      }
      if(path==="/api/admin/syllabus"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const course=await courseFromUi(String(body.courseId??""));
        if(!course) return fail("Select a valid course.",400,origin);
        let moduleId=null;
        if(body.submodule) {
          const slug=String(body.submodule).toLowerCase().replace(/\\s+/g,"-");
          const {data:m}=await admin.from("course_modules").select("id").eq("course_id",course.id).eq("slug",slug).maybeSingle();
          moduleId=m?.id??null;
        }
        const {data:item,error}=await admin.from("syllabus_items").insert({
          course_id:course.id,module_id:moduleId,title_en:String(body.title??"").trim(),title_ur:"",
          description_en:String(body.description??""),description_ur:"",sort_order:Number(body.sortOrder)||1,
          item_type:"lesson",status:"published",created_by:c.user.id,
        }).select("*").single();
        if(error) throw error;
        await logAudit(c,"syllabus.created","syllabus_items",item.id,null,null,item);
        return json({item},201,origin);
      }
      const syllabusMatch=path.match(new RegExp("^/api/admin/syllabus/([^/]+)$"));
      if(syllabusMatch&&method==="DELETE") {
        const {data:before}=await admin.from("syllabus_items").select("*").eq("id",syllabusMatch[1]).maybeSingle();
        if(!before) return fail("Syllabus item not found.",404,origin);
        const {error}=await admin.from("syllabus_items").update({status:"archived",updated_by:c.user.id}).eq("id",before.id);
        if(error) throw error;
        await logAudit(c,"syllabus.archived","syllabus_items",before.id,null,before,{status:"archived"});
        return json({ok:true},200,origin);
      }
      if(path==="/api/admin/sources"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const course=body.courseId?await courseFromUi(String(body.courseId)):null;
        let moduleId=null;
        if(body.submodule&&course) {
          const slug=String(body.submodule).toLowerCase().replace(/\\s+/g,"-");
          const {data:m}=await admin.from("course_modules").select("id").eq("course_id",course.id).eq("slug",slug).maybeSingle();
          moduleId=m?.id??null;
        }
        const batch=String(body.batchId??"ALL")==="ALL"?null:await batchFromUi(String(body.batchId));
        if(body.resourceType!=="external_link"&&!body.mediaObjectId) return fail("Upload resource files through the secure R2 media uploader; Base64 file uploads are not accepted.",501,origin);
        if(body.resourceType==="external_link"&&!String(body.externalUrl??"").startsWith("https://")) return fail("Enter a secure HTTPS resource link.",400,origin);
        const {data:item,error}=await admin.from("source_resources").insert({
          title_en:String(body.title??"").trim(),title_ur:"",description_en:String(body.description??""),description_ur:"",
          resource_type:String(body.resourceType??"external_link"),course_id:course?.id??null,module_id:moduleId,
          batch_id:batch?.id??null,media_object_id:body.mediaObjectId??null,
          external_url:body.resourceType==="external_link"?String(body.externalUrl):null,status:"published",created_by:c.user.id,
        }).select("*").single();
        if(error) throw error;
        await logAudit(c,"source.published","source_resources",item.id,batch?.id??null,null,item);
        return json({item},201,origin);
      }
      const sourceMatch=path.match(new RegExp("^/api/admin/sources/([^/]+)$"));
      if(sourceMatch&&method==="DELETE") {
        const {data:before}=await admin.from("source_resources").select("*").eq("id",sourceMatch[1]).maybeSingle();
        if(!before||!batchAllowed(c,before.batch_id)) return fail("Resource not found in your assigned scope.",404,origin);
        const {error}=await admin.from("source_resources").update({status:"archived",updated_by:c.user.id}).eq("id",before.id);
        if(error) throw error;
        await logAudit(c,"source.archived","source_resources",before.id,before.batch_id,before,{status:"archived"});
        return json({ok:true},200,origin);
      }
      if(path==="/api/admin/announcements"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const batch=String(body.batchId??"ALL")==="ALL"?null:await batchFromUi(String(body.batchId));
        if(batch&&!batchAllowed(c,batch.id)) return fail("You cannot publish to another batch.",403,origin);
        const {data:item,error}=await admin.from("announcements").insert({
          title_en:String(body.title??"").trim(),title_ur:"",body_en:String(body.body??"").trim(),body_ur:"",
          audience:"students",batch_id:batch?.id??(c.profile.role==="batch_admin"?c.profile.assigned_batch_id:null),
          is_pinned:Boolean(body.pinned),status:"published",published_at:new Date().toISOString(),created_by:c.user.id,
        }).select("*").single();
        if(error) throw error;
        await logAudit(c,"announcement.published","announcements",item.id,item.batch_id,null,item);
        return json({announcement:item},201,origin);
      }
      const announcementMatch=path.match(new RegExp("^/api/admin/announcements/([^/]+)$"));
      if(announcementMatch&&method==="DELETE") {
        const {data:before}=await admin.from("announcements").select("*").eq("id",announcementMatch[1]).maybeSingle();
        if(!before||!batchAllowed(c,before.batch_id)) return fail("Announcement not found in your assigned scope.",404,origin);
        const {error}=await admin.from("announcements").update({status:"archived",updated_by:c.user.id}).eq("id",before.id);
        if(error) throw error;
        await logAudit(c,"announcement.archived","announcements",before.id,before.batch_id,before,{status:"archived"});
        return json({ok:true},200,origin);
      }
      const diaryMatch=path.match(new RegExp("^/api/admin/diaries/([^/]+)$"));
      if(diaryMatch&&method==="PATCH") {
        const body=await req.json().catch(()=>({}));
        const {data:before}=await admin.from("daily_diary_entries").select("*").eq("id",diaryMatch[1]).maybeSingle();
        if(!before) return fail("Diary entry not found.",404,origin);
        const {data:student}=await admin.from("profiles").select("assigned_batch_id").eq("id",before.student_id).maybeSingle();
        if(!student||!batchAllowed(c,student.assigned_batch_id)) return fail("Diary entry is outside your assigned batch.",403,origin);
        const statusMap:Record<string,string>={Approved:"approved","Needs Revision":"needs_revision",Deleted:"deleted"};
        const status=statusMap[String(body.reviewStatus)]??"needs_revision";
        const {data:after,error}=await admin.from("daily_diary_entries").update({status,moderation_note:String(body.moderationNote??""),reviewed_by:c.user.id,updated_at:new Date().toISOString()}).eq("id",before.id).select("*").single();
        if(error) throw error;
        await logAudit(c,"diary.moderated","daily_diary_entries",before.id,student.assigned_batch_id,before,after);
        return json({entry:after},200,origin);
      }
      if(path==="/api/admin/courses"&&method==="GET") return json(await adminCourses(c),200,origin);
      if(path==="/api/admin/diaries"&&method==="GET") return json(await adminDiaries(c),200,origin);
      if(path==="/api/admin/fees/record"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const studentId=String(body.studentId??"");
        const {data:student}=await admin.from("profiles").select("*").eq("id",studentId).eq("role","student").maybeSingle();
        if(!student||!batchAllowed(c,student.assigned_batch_id)) return fail("Student not found in your assigned batch.",404,origin);
        const amount=Math.max(0,Number(body.amountPkr)||0);
        if(amount<=0) return fail("Enter a payment amount greater than zero.",400,origin);
        const {data:plan}=await admin.from("fee_plans").select("*").eq("student_id",studentId).eq("status","active").order("created_at",{ascending:false}).limit(1).maybeSingle();
        if(!plan) return fail("Create a fee plan or installment for this student before recording a payment.",409,origin);
        const {data:installment}=await admin.from("fee_installments").select("*").eq("fee_plan_id",plan.id).eq("period_label",String(body.monthLabel??"")).in("status",["pending","partial","overdue"]).maybeSingle();
        const receiptNo="IBA-"+pktParts().dateStr.replaceAll("-","")+"-"+randomToken().slice(0,8).toUpperCase();
        const {data:payment,error}=await admin.from("fee_payments").insert({
          fee_plan_id:plan.id,installment_id:installment?.id??null,student_id:studentId,
          amount_paid:amount,currency:"PKR",paid_at:new Date().toISOString(),
          period_covered:String(body.monthLabel??""),payment_method:String(body.method??"Cash"),
          receipt_number:receiptNo,status:"paid",recorded_by:c.user.id,updated_by:c.user.id,
        }).select("*").single();
        if(error) throw error;
        if(installment) {
          const {data:prior}=await admin.from("fee_payments").select("amount_paid").eq("installment_id",installment.id).eq("status","paid");
          const total=(prior??[]).reduce((n:number,x:any)=>n+Number(x.amount_paid??0),0);
          await admin.from("fee_installments").update({status:total>=Number(installment.amount_due)?"paid":"partial"}).eq("id",installment.id);
        }
        await logAudit(c,"fee.payment_recorded","fee_payments",payment.id,student.assigned_batch_id,null,payment);
        return json({transaction:{id:payment.id,receiptNo,amountPkr:amount,monthLabel:payment.period_covered,method:payment.payment_method,status:"Recorded"}},201,origin);
      }
      if(path==="/api/admin/fees/installments"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const studentId=String(body.studentId??"");
        const {data:student}=await admin.from("profiles").select("*").eq("id",studentId).eq("role","student").maybeSingle();
        if(!student||!batchAllowed(c,student.assigned_batch_id)) return fail("Student not found in your assigned batch.",404,origin);
        const amount=Math.max(0,Number(body.amountDuePkr)||0);
        const dueDate=String(body.dueDate??"");
        if(amount<=0||dueDate.length!==10) return fail("Enter a valid installment amount and due date.",400,origin);
        let {data:plan}=await admin.from("fee_plans").select("*").eq("student_id",studentId).eq("status","active").order("created_at",{ascending:false}).limit(1).maybeSingle();
        if(!plan) {
          const {data:newPlan,error}=await admin.from("fee_plans").insert({student_id:studentId,currency:"PKR",total_fee:0,discount_amount:0,adjustment_amount:0,status:"active",effective_from:pktParts().dateStr,created_by:c.user.id}).select("*").single();
          if(error) throw error;
          plan=newPlan;
        }
        const {data:last}=await admin.from("fee_installments").select("sequence_no").eq("fee_plan_id",plan.id).order("sequence_no",{ascending:false}).limit(1).maybeSingle();
        const {data:item,error}=await admin.from("fee_installments").insert({
          fee_plan_id:plan.id,sequence_no:Number(last?.sequence_no??0)+1,
          period_label:String(body.periodLabel??"").trim(),due_date:dueDate,amount_due:amount,status:"pending",
        }).select("*").single();
        if(error) throw error;
        const {data:all}=await admin.from("fee_installments").select("amount_due").eq("fee_plan_id",plan.id).neq("status","voided");
        const total=(all??[]).reduce((n:number,x:any)=>n+Number(x.amount_due??0),0);
        await admin.from("fee_plans").update({total_fee:total,updated_by:c.user.id}).eq("id",plan.id);
        await logAudit(c,"fee.installment_created","fee_installments",item.id,student.assigned_batch_id,null,item);
        return json({installment:{id:item.id,periodLabel:item.period_label,dueDate:item.due_date,amountDuePkr:Number(item.amount_due),status:item.status}},201,origin);
      }
      const feeReceiptMatch=path.match(new RegExp("^/api/admin/fees/receipt/([^/]+)$"));
      if(feeReceiptMatch&&method==="GET") {
        const {data:payment}=await admin.from("fee_payments").select("*").eq("id",feeReceiptMatch[1]).maybeSingle();
        if(!payment) return fail("Payment receipt not found.",404,origin);
        const {data:student}=await admin.from("profiles").select("full_name,student_code,assigned_batch_id").eq("id",payment.student_id).maybeSingle();
        if(!student||!batchAllowed(c,student.assigned_batch_id)) return fail("Receipt is outside your assigned batch.",403,origin);
        const {data:batch}=await admin.from("batches").select("sort_order").eq("id",student.assigned_batch_id).maybeSingle();
        return pdfResponse(["THE INSPIRE BUSINESS ACADEMY","OFFICIAL PAYMENT RECEIPT","Receipt No: "+payment.receipt_number,"Student: "+student.full_name+" ("+student.student_code+")","Batch: "+(batch?uiBatchId(batch.sort_order):""),"Amount: Rs."+payment.amount_paid+"/-","Period: "+(payment.period_covered??""),"Method: "+(payment.payment_method??""),"Paid At: "+payment.paid_at,"Status: "+payment.status],"iba-receipt-"+(payment.receipt_number??payment.id)+".pdf",origin);
      }
      const feeMatch=path.match(new RegExp("^/api/admin/fees/([^/]+)$"));
      if(feeMatch&&method==="PATCH") {
        const body=await req.json().catch(()=>({}));
        const {data:before}=await admin.from("fee_payments").select("*").eq("id",feeMatch[1]).maybeSingle();
        if(!before) return fail("Payment transaction not found.",404,origin);
        const {data:student}=await admin.from("profiles").select("assigned_batch_id").eq("id",before.student_id).maybeSingle();
        if(!student||!batchAllowed(c,student.assigned_batch_id)) return fail("Payment is outside your assigned batch.",403,origin);
        if(before.status==="voided") return fail("This transaction is already voided.",409,origin);
        const {data:after,error}=await admin.from("fee_payments").update({status:"voided",voided_at:new Date().toISOString(),void_reason:String(body.voidReason??"").trim(),updated_by:c.user.id}).eq("id",before.id).select("*").single();
        if(error) throw error;
        if(before.installment_id) {
          const {data:payments}=await admin.from("fee_payments").select("amount_paid").eq("installment_id",before.installment_id).eq("status","paid");
          const {data:inst}=await admin.from("fee_installments").select("amount_due").eq("id",before.installment_id).maybeSingle();
          const total=(payments??[]).reduce((n:number,x:any)=>n+Number(x.amount_paid??0),0);
          if(inst) await admin.from("fee_installments").update({status:total>=Number(inst.amount_due)?"paid":total>0?"partial":"pending"}).eq("id",before.installment_id);
        }
        await logAudit(c,"fee.payment_voided","fee_payments",before.id,student.assigned_batch_id,before,after,String(body.voidReason??""));
        return json({transaction:{id:after.id,status:"Voided",voidReason:after.void_reason}},200,origin);
      }
      if(path==="/api/admin/certificates"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const studentId=String(body.studentId??"");
        const {data:student}=await admin.from("profiles").select("*").eq("id",studentId).eq("role","student").maybeSingle();
        if(!student||!batchAllowed(c,student.assigned_batch_id)) return fail("Student not found in your assigned batch.",404,origin);
        const title=String(body.credentialTitle??"").trim();
        if(!title) return fail("Credential title is required.",400,origin);
        if(/typing/i.test(title)) {
          const {data:attempts}=await admin.from("typing_course_attempts").select("round_id").eq("student_id",studentId).eq("passed",true);
          const {data:rounds}=await admin.from("typing_course_rounds").select("id").eq("is_active",true);
          const passed=new Set((attempts??[]).map((x:any)=>x.round_id));
          if((rounds??[]).length!==10||(rounds??[]).some((x:any)=>!passed.has(x.id))) return fail("Bilingual Typing course certificate requires all 10 rounds to be passed.",409,origin);
        }
        const id=crypto.randomUUID();
        const code=(await hmacHex("certificate:"+id)).slice(0,32).toUpperCase();
        const {data:page}=await admin.from("site_pages").select("content_json").eq("page_key","home").eq("locale","en").maybeSingle();
        const signatory=page?.content_json?.certificateSignatory??"Mr. Adeel Bhatti";
        const {data:certificate,error}=await admin.from("certificates").insert({
          id,student_id:studentId,certificate_type:"course_completion",credential_title:title,
          issue_date:pktParts().dateStr,signatory_name:signatory,signatory_role:"CEO & Lead Instructor",
          verification_nonce_hash:await textHash(code),status:"active",issued_by:c.user.id,
        }).select("*").single();
        if(error) throw error;
        await logAudit(c,"certificate.issued","certificates",certificate.id,student.assigned_batch_id,null,certificate);
        return json({certificateId:certificate.id,verificationCode:code},201,origin);
      }
      const revokeCertMatch=path.match(new RegExp("^/api/admin/certificates/([^/]+)/revoke$"));
      if(revokeCertMatch&&method==="PATCH") {
        const body=await req.json().catch(()=>({}));
        const {data:before}=await admin.from("certificates").select("*").eq("id",revokeCertMatch[1]).maybeSingle();
        if(!before) return fail("Certificate not found.",404,origin);
        const {data:student}=await admin.from("profiles").select("assigned_batch_id").eq("id",before.student_id).maybeSingle();
        if(!student||!batchAllowed(c,student.assigned_batch_id)) return fail("Certificate is outside your assigned batch.",403,origin);
        const {data:after,error}=await admin.from("certificates").update({status:"revoked",revoked_at:new Date().toISOString(),revocation_reason:String(body.revocationReason??"").trim()}).eq("id",before.id).select("*").single();
        if(error) throw error;
        await logAudit(c,"certificate.revoked","certificates",before.id,student.assigned_batch_id,before,after);
        return json({ok:true},200,origin);
      }
      const certificatePdfMatch=path.match(new RegExp("^/api/admin/certificates/([^/]+)/pdf$"));
      if(certificatePdfMatch&&method==="GET") {
        const {data:cert}=await admin.from("certificates").select("*").eq("id",certificatePdfMatch[1]).maybeSingle();
        if(!cert) return fail("Certificate not found.",404,origin);
        const {data:student}=await admin.from("profiles").select("full_name,student_code,assigned_batch_id").eq("id",cert.student_id).maybeSingle();
        if(!student||!batchAllowed(c,student.assigned_batch_id)) return fail("Certificate is outside your assigned batch.",403,origin);
        const code=(await hmacHex("certificate:"+cert.id)).slice(0,32).toUpperCase();
        if(await textHash(code)!==cert.verification_nonce_hash) return fail("Certificate verification data is invalid.",500,origin);
        return pdfResponse(["THE INSPIRE BUSINESS ACADEMY","CERTIFICATE OF ACHIEVEMENT","This certifies that "+student.full_name,"Roll No: "+student.student_code,"has successfully completed: "+cert.credential_title,"Issue Date: "+cert.issue_date,"Verification Code: "+code,"Status: "+cert.status,"Signed: "+cert.signatory_name,cert.signatory_role??""],"iba-certificate-"+cert.id+".pdf",origin);
      }
      if(path==="/api/admin/reports/preview"&&method==="GET") {
        const batch=await batchFromUi(url.searchParams.get("batchId")??"BATCH_1");
        if(!batch||!batchAllowed(c,batch.id)) return fail("You cannot access this batch.",403,origin);
        const today=pktParts().dateStr;
        const defaultFrom=new Date(Date.now()-6*86400000).toISOString().slice(0,10);
        const fromDate=url.searchParams.get("fromDate")||defaultFrom;
        const toDate=url.searchParams.get("toDate")||today;
        const {data:profiles}=await admin.from("profiles").select("id,full_name,student_code").eq("role","student").eq("assigned_batch_id",batch.id).order("full_name");
        const students=(profiles??[]).map((p:any)=>({id:p.id,rollNo:p.student_code,fullName:p.full_name}));
        const studentId=url.searchParams.get("studentId")||students[0]?.id;
        if(!studentId) return json({fromDate,toDate,students,previewLines:["No students are assigned to this batch yet."]},200,origin);
        const result=await reportLines(c,studentId,url.searchParams.get("reportType")??"weekly-student",fromDate,toDate);
        return json({fromDate,toDate,students,previewLines:result.lines},200,origin);
      }
      if(path==="/api/admin/reports/whatsapp"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const {data:student}=await admin.from("profiles").select("*").eq("id",String(body.studentId??"")).eq("role","student").maybeSingle();
        if(!student||!batchAllowed(c,student.assigned_batch_id)) return fail("Student not found in your assigned batch.",404,origin);
        const today=pktParts().dateStr;
        const from=new Date(Date.now()-6*86400000).toISOString().slice(0,10);
        const result=await reportLines(c,student.id,String(body.reportType??"weekly-student"),from,today);
        const custom=String(body.customNote??"").trim();
        const prefilledText=[...result.lines,custom?"Note: "+custom:"","This report was prepared by The Inspire Business Academy. Please contact the academy for any clarification."].filter(Boolean).join("\n");
        const phone=String(student.father_phone??student.phone??"").replace(/\D/g,"");
        const waUrl=phone?"https://wa.me/"+phone+"?text="+encodeURIComponent(prefilledText):"";
        return json({waUrl,guardianPhone:student.father_phone??student.phone??"",prefilledText,manualAttachmentReminder:"Download the PDF report, attach it manually in WhatsApp, and press Send yourself."},200,origin);
      }
      if(path==="/api/admin/reports/pdf"&&method==="GET") {
        const studentId=url.searchParams.get("studentId")??"";
        const reportType=url.searchParams.get("reportType")??"weekly-student";
        const fromDate=url.searchParams.get("fromDate")??new Date(Date.now()-6*86400000).toISOString().slice(0,10);
        const toDate=url.searchParams.get("toDate")??pktParts().dateStr;
        if(!studentId) return fail("Select a student before downloading a report.",400,origin);
        const result=await reportLines(c,studentId,reportType,fromDate,toDate);
        return pdfResponse(result.lines,"iba-"+reportType+"-"+result.student.rollNo+".pdf",origin);
      }
      if(path==="/api/admin/fees"&&method==="GET") return json(await adminFees(c),200,origin);
      if(path==="/api/admin/testimonials"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const publish=Boolean(body.publishNow);
        const consent=Boolean(body.consentConfirmed);
        if(publish&&!consent) return fail("Record the student's explicit consent before publishing a testimonial.",409,origin);
        const batch=await batchFromUi(String(body.batchId??""));
        if(batch&&!batchAllowed(c,batch.id)) return fail("You cannot publish a testimonial for another batch.",403,origin);
        const {data:item,error}=await admin.from("testimonials").insert({
          display_name:String(body.studentName??"").trim(),quote_en:String(body.quote??"").trim(),quote_ur:"",
          batch_id:batch?.id??null,course_title_en:String(body.courseTitle??""),
          consent_recorded_at:consent?new Date().toISOString():null,
          status:publish&&consent?"approved":"pending",created_by:c.user.id,approved_by:publish?c.user.id:null,
          published_at:publish?new Date().toISOString():null,
        }).select("*").single();
        if(error) throw error;
        await logAudit(c,publish?"testimonial.published":"testimonial.created","testimonials",item.id,batch?.id??null,null,item);
        return json({testimonial:item},201,origin);
      }
      const testimonialMatch=path.match(new RegExp("^/api/admin/testimonials/([^/]+)$"));
      if(testimonialMatch&&method==="PATCH") {
        const body=await req.json().catch(()=>({}));
        const {data:before}=await admin.from("testimonials").select("*").eq("id",testimonialMatch[1]).maybeSingle();
        if(!before) return fail("Testimonial not found.",404,origin);
        if(c.profile.role==="batch_admin"&&before.batch_id!==c.profile.assigned_batch_id) return fail("Testimonial is outside your assigned batch.",403,origin);
        const requested=String(body.status??"Draft");
        const status=requested==="Published"?"approved":requested==="Rejected"?"rejected":requested==="Revoked"?"revoked":"pending";
        if(status==="approved"&&!before.consent_recorded_at) return fail("Explicit student consent is required before public publication.",409,origin);
        const {data:after,error}=await admin.from("testimonials").update({status,approved_by:status==="approved"?c.user.id:before.approved_by,published_at:status==="approved"?new Date().toISOString():null}).eq("id",before.id).select("*").single();
        if(error) throw error;
        await logAudit(c,"testimonial.moderated","testimonials",before.id,before.batch_id,before,after);
        return json({testimonial:after},200,origin);
      }
      const showcaseMatch=path.match(new RegExp("^/api/admin/showcase/([^/]+)$"));
      if(showcaseMatch&&method==="PATCH") {
        const body=await req.json().catch(()=>({}));
        const {data:before}=await admin.from("portfolio_items").select("*").eq("id",showcaseMatch[1]).maybeSingle();
        if(!before) return fail("Portfolio item not found.",404,origin);
        const {data:student}=await admin.from("profiles").select("assigned_batch_id").eq("id",before.student_id).maybeSingle();
        if(!student||!batchAllowed(c,student.assigned_batch_id)) return fail("Portfolio item is outside your assigned batch.",403,origin);
        const publish=body.adminShowcaseStatus==="Published";
        if(publish&&!before.consent_recorded_at) return fail("Explicit student consent is required before public showcase publication.",409,origin);
        const {data:after,error}=await admin.from("portfolio_items").update({
          visibility:publish?"public_showcase":"private",status:"published",
          consent_status:publish?"approved":before.consent_status,
          approved_by:publish?c.user.id:before.approved_by,approved_at:publish?new Date().toISOString():before.approved_at,
        }).eq("id",before.id).select("*").single();
        if(error) throw error;
        await logAudit(c,publish?"portfolio.public_approved":"portfolio.made_private","portfolio_items",before.id,student.assigned_batch_id,before,after);
        return json({item:after},200,origin);
      }
      if(path==="/api/admin/showcase-awards"&&method==="POST") {
        const body=await req.json().catch(()=>({}));
        const studentId=String(body.studentId??"");
        const {data:student}=await admin.from("profiles").select("*").eq("id",studentId).eq("role","student").maybeSingle();
        if(!student||!batchAllowed(c,student.assigned_batch_id)) return fail("Student not found in your assigned batch.",404,origin);
        const awardType=String(body.awardType??"");
        if(!["student_of_week","student_of_month"].includes(awardType)) return fail("Invalid spotlight award type.",400,origin);
        const periodKind=awardType==="student_of_week"?"weekly":"monthly";
        let {data:snapshot}=await admin.from("ranking_snapshots").select("*").eq("student_id",studentId).eq("period_kind",periodKind).order("computed_at",{ascending:false}).limit(1).maybeSingle();
        if(!snapshot&&body.overrideReason) {
          const fallback=await admin.from("ranking_snapshots").select("*").eq("student_id",studentId).order("computed_at",{ascending:false}).limit(1).maybeSingle();
          snapshot=fallback.data;
        }
        if(!snapshot) return fail("A verified ranking snapshot is required before publishing a Student of the Week/Month award.",409,origin);
        const {data:award,error}=await admin.from("showcase_awards").insert({
          award_type:awardType,student_id:studentId,period_start:snapshot.period_start,period_end:snapshot.period_end,
          ranking_snapshot_id:snapshot.id,status:"approved",override_reason:String(body.overrideReason??"").trim()||null,
          approved_by:c.user.id,published_at:new Date().toISOString(),
        }).select("*").single();
        if(error) throw error;
        await logAudit(c,"showcase_award.published","showcase_awards",award.id,student.assigned_batch_id,null,award);
        return json({award},201,origin);
      }
      if(path==="/api/admin/blog"&&method==="POST") {
        if(c.profile.role!=="super_admin") return fail("Only Super Admin can publish public blog content.",403,origin);
        const body=await req.json().catch(()=>({}));
        const title=String(body.title??"").trim();
        if(title.length<3) return fail("Blog title is required.",400,origin);
        const course=body.courseId?await courseFromUi(String(body.courseId)):null;
        const slug=slugify(title)+"-"+randomToken().slice(0,6).toLowerCase();
        const {data:post,error}=await admin.from("blog_posts").insert({
          slug,title_en:title,title_ur:String(body.titleUr??""),
          excerpt_en:String(body.summary??""),excerpt_ur:String(body.summaryUr??""),
          body_en:String(body.summary??""),body_ur:String(body.summaryUr??""),
          course_id:course?.id??null,category:String(body.category??"Learning Resources"),
          author_label:"The Inspire Business Academy",status:"published",
          published_at:new Date().toISOString(),created_by:c.user.id,
        }).select("*").single();
        if(error) throw error;
        await logAudit(c,"blog.published","blog_posts",post.id,null,null,post);
        return json({article:post},201,origin);
      }
      const blogMatch=path.match(new RegExp("^/api/admin/blog/([^/]+)$"));
      if(blogMatch&&method==="DELETE") {
        if(c.profile.role!=="super_admin") return fail("Only Super Admin can archive public blog content.",403,origin);
        const {data:before}=await admin.from("blog_posts").select("*").eq("id",blogMatch[1]).maybeSingle();
        if(!before) return fail("Blog article not found.",404,origin);
        const {data:after,error}=await admin.from("blog_posts").update({status:"archived",updated_by:c.user.id}).eq("id",before.id).select("*").single();
        if(error) throw error;
        await logAudit(c,"blog.archived","blog_posts",before.id,null,before,after);
        return json({ok:true},200,origin);
      }
      if(path==="/api/admin/site-settings"&&method==="PATCH") {
        if(c.profile.role!=="super_admin") return fail("Only Super Admin can edit public academy website settings.",403,origin);
        const body=await req.json().catch(()=>({}));
        const {data:existing}=await admin.from("site_pages").select("*").eq("page_key","home").eq("locale","en").maybeSingle();
        const content={...(existing?.content_json??{})};
        if(body.heroHeading!==undefined)content.heroHeading=String(body.heroHeading);
        if(body.announcementBanner!==undefined)content.announcementBanner=String(body.announcementBanner);
        if(body.certificateSignatory!==undefined)content.certificateSignatory=String(body.certificateSignatory);
        const {data:page,error}=await admin.from("site_pages").upsert({
          page_key:"home",locale:"en",title:"Home",content_json:content,status:"published",
          published_at:new Date().toISOString(),updated_by:c.user.id,
        },{onConflict:"page_key,locale"}).select("*").single();
        if(error) throw error;
        await logAudit(c,"site_settings.updated","site_pages",page.id,null,existing,page);
        return json({ok:true,siteSettings:content},200,origin);
      }
      if(path==="/api/admin/content"&&method==="GET") return json(await adminContent(c),200,origin);
      if(path==="/api/admin/ai"&&method==="GET") return json({proposals:[]},200,origin);
      if(path==="/api/admin/assessments"&&method==="GET") return json(await adminAssessments(c),200,origin);
      if(path==="/api/admin/assessments/daily-test"&&method==="POST") {
        const result=await createDailyTest(c,await req.json().catch(()=>({})));
        return json(result,201,origin);
      }
      return fail("This administrator API operation is not implemented yet.",501,origin);
    }
    return fail("API route not found.",404,origin);
  } catch (error) {
    console.error("iba-api error",error);
    return fail(error instanceof Error?error.message:"Unexpected server error.",500,origin);
  }
});
