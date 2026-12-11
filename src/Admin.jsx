import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BarChart3, Check, ImagePlus, LogOut, RefreshCw, Save, ShieldCheck, Star, Trash2, Upload } from "lucide-react";
import { ADMIN_EMAIL, settingsFromRow, settingsToRow, supabase } from "./supabase.js";
import "./admin.css";

const MONTHS = Array.from({ length: 12 }, (_, index) =>
  new Intl.DateTimeFormat("en-IN", { month: "long" }).format(new Date(2026, index, 1)),
);

function getErrorMessage(error) {
  return error?.message || "The request failed. Please try again.";
}

function AdminPage() {
  const [stage, setStage] = useState(supabase ? "loading" : "unconfigured");
  const [password, setPassword] = useState("");
  const [factorId, setFactorId] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [totpSecret, setTotpSecret] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [visits, setVisits] = useState([]);
  const [reviewName, setReviewName] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState("5");
  const [reviewImage, setReviewImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const reviewFormRef = useRef(null);

  const loadDashboard = useCallback(async () => {
    if (!supabase) return;
    setStage("dashboard-loading");
    setError("");
    const adminCheck = await supabase.rpc("is_paperpilot_admin");
    if (adminCheck.error) {
      setError(getErrorMessage(adminCheck.error));
      setStage("dashboard-error");
      return;
    }
    if (adminCheck.data !== true) {
      const assurance = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      const level = assurance.error ? "unknown" : assurance.data.currentLevel || "unknown";
      setError(`Supabase did not recognize this session as the admin (MFA level: ${level}). Sign in as ${ADMIN_EMAIL} and complete authenticator verification.`);
      setStage("dashboard-error");
      return;
    }
    const [settingsResult, reviewsResult, visitsResult] = await Promise.all([
      supabase.from("site_settings").select("*").eq("id", 1).single(),
      supabase.from("customer_reviews").select("*").order("created_at", { ascending: false }),
      supabase.rpc("admin_visit_summary"),
    ]);
    const failedResult = [settingsResult, reviewsResult, visitsResult].find((result) => result.error);
    if (failedResult) {
      setError(getErrorMessage(failedResult.error));
      setStage("dashboard-error");
      return;
    }
    const loadedSettings = settingsFromRow(settingsResult.data);
    setDraft(loadedSettings);
    setReviews(reviewsResult.data);
    setVisits(visitsResult.data);
    setStage("dashboard");
  }, []);

  const continueWithSession = useCallback(async (session) => {
    if (!supabase || !session) {
      setStage("login");
      return;
    }
    if (session.user.email?.toLowerCase() !== ADMIN_EMAIL) {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) console.error("Could not sign out an unauthorized admin session:", signOutError);
      setError("This account is not permitted to access the PaperPilot admin.");
      setStage("login");
      return;
    }

    setStage("checking");
    setError("");
    const assurance = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assurance.error) {
      setError(getErrorMessage(assurance.error));
      setStage("login");
      return;
    }
    if (assurance.data.currentLevel === "aal2") {
      await loadDashboard();
      return;
    }

    const factors = await supabase.auth.mfa.listFactors();
    if (factors.error) {
      setError(getErrorMessage(factors.error));
      setStage("login");
      return;
    }
    const verifiedFactor = factors.data.totp.find((factor) => factor.status === "verified");
    if (verifiedFactor) {
      const challenge = await supabase.auth.mfa.challenge({ factorId: verifiedFactor.id });
      if (challenge.error) {
        setError(getErrorMessage(challenge.error));
        setStage("login");
        return;
      }
      setFactorId(verifiedFactor.id);
      setChallengeId(challenge.data.id);
      setStage("verify");
      return;
    }

    const enrollment = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "PaperPilot admin",
    });
    if (enrollment.error) {
      setError(getErrorMessage(enrollment.error));
      setStage("login");
      return;
    }
    setFactorId(enrollment.data.id);
    setQrCode(enrollment.data.totp.qr_code);
    setTotpSecret(enrollment.data.totp.secret);
    setStage("enroll");
  }, [loadDashboard]);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) {
        setError(getErrorMessage(sessionError));
        setStage("login");
        return;
      }
      void continueWithSession(data.session);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" && active) {
        setDraft(null);
        setStage("login");
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [continueWithSession]);

  const handleSignIn = async (event) => {
    event.preventDefault();
    if (!supabase) return;
    setError("");
    setMessage("");
    setStage("checking");
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: ADMIN_EMAIL,
      password,
    });
    setPassword("");
    if (signInError) {
      setError("Email or password is incorrect, or the account has not been verified.");
      setStage("login");
      return;
    }
    await continueWithSession(data.session);
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(getErrorMessage(signOutError));
      return;
    }
    setMessage("");
  };

  const verifyTotp = async (event) => {
    event.preventDefault();
    if (!supabase) return;
    setSaving(true);
    setError("");
    let currentChallengeId = challengeId;
    if (!currentChallengeId) {
      const challenge = await supabase.auth.mfa.challenge({ factorId });
      if (challenge.error) {
        setError(getErrorMessage(challenge.error));
        setSaving(false);
        return;
      }
      currentChallengeId = challenge.data.id;
    }
    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: currentChallengeId,
      code: verificationCode.trim(),
    });
    setSaving(false);
    if (verifyError) {
      setError("That verification code was not accepted. Check your authenticator app and try again.");
      return;
    }
    setVerificationCode("");
    setQrCode("");
    setTotpSecret("");
    await loadDashboard();
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    if (!supabase || !draft) return;
    setSaving(true);
    setError("");
    setMessage("");
    const { data, error: saveError } = await supabase
      .from("site_settings")
      .update(settingsToRow(draft))
      .eq("id", 1)
      .select("*")
      .single();
    setSaving(false);
    if (saveError) {
      setError(saveError.code === "PGRST116"
        ? "Supabase verified the admin session but found no settings row to update. Re-run supabase/setup.sql in this project's SQL Editor and confirm the site_settings row with id 1 exists."
        : getErrorMessage(saveError));
      return;
    }
    const savedSettings = settingsFromRow(data);
    setDraft(savedSettings);
    setMessage("Settings saved and published.");
  };

  const submitReview = async (event) => {
    event.preventDefault();
    if (!supabase) return;
    setSaving(true);
    setError("");
    setMessage("");
    let imagePath = null;
    if (reviewImage) {
      const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[reviewImage.type];
      if (!extension || reviewImage.size > 5 * 1024 * 1024) {
        setError("Choose a JPG, PNG, or WebP image smaller than 5 MB.");
        setSaving(false);
        return;
      }
      imagePath = `${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("customer-reviews")
        .upload(imagePath, reviewImage, { contentType: reviewImage.type, upsert: false });
      if (uploadError) {
        setError(getErrorMessage(uploadError));
        setSaving(false);
        return;
      }
    }
    const { error: insertError } = await supabase.from("customer_reviews").insert({
      customer_name: reviewName.trim(),
      review_text: reviewText.trim(),
      rating: Number(reviewRating),
      image_path: imagePath,
      is_published: true,
    });
    if (insertError) {
      if (imagePath) {
        const { error: cleanupError } = await supabase.storage.from("customer-reviews").remove([imagePath]);
        if (cleanupError) console.error("Could not remove the unused review image:", cleanupError);
      }
      setError(getErrorMessage(insertError));
      setSaving(false);
      return;
    }
    setReviewName("");
    setReviewText("");
    setReviewRating("5");
    setReviewImage(null);
    reviewFormRef.current?.reset();
    setSaving(false);
    setMessage("Review published.");
    await loadDashboard();
  };

  const toggleReview = async (review) => {
    if (!supabase) return;
    const { error: updateError } = await supabase.from("customer_reviews")
      .update({ is_published: !review.is_published }).eq("id", review.id);
    if (updateError) {
      setError(getErrorMessage(updateError));
      return;
    }
    await loadDashboard();
    setMessage(review.is_published ? "Review hidden." : "Review published.");
  };

  const deleteReview = async (review) => {
    if (!supabase || !window.confirm(`Permanently delete the review from ${review.customer_name}?`)) return;
    setError("");
    const { error: deleteError } = await supabase.from("customer_reviews").delete().eq("id", review.id);
    if (deleteError) {
      setError(getErrorMessage(deleteError));
      return;
    }
    let imageCleanupError = "";
    if (review.image_path) {
      const { error: imageError } = await supabase.storage.from("customer-reviews").remove([review.image_path]);
      if (imageError) imageCleanupError = `Review deleted, but its image could not be deleted: ${getErrorMessage(imageError)}`;
    }
    await loadDashboard();
    if (imageCleanupError) setError(imageCleanupError);
    else setMessage("Review deleted.");
  };

  const { chartDays, totalVisits } = useMemo(() => {
    const counts = new Map(visits.map((visit) => [visit.visit_date, Number(visit.total_visits)]));
    const today = new Date();
    const days = Array.from({ length: 14 }, (_, index) => {
      const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (13 - index)));
      const key = date.toISOString().slice(0, 10);
      return { key, label: date.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }), count: counts.get(key) || 0 };
    });
    return { chartDays: days, totalVisits: visits.reduce((total, visit) => total + Number(visit.total_visits), 0) };
  }, [visits]);
  const maxVisits = Math.max(...chartDays.map((day) => day.count), 1);

  if (stage === "unconfigured") {
    return <AdminShell><MessagePanel title="Admin setup required">Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in your deployment environment, then deploy again.</MessagePanel></AdminShell>;
  }
  if (["loading", "checking", "dashboard-loading"].includes(stage)) {
    return <AdminShell><MessagePanel title="Securing admin session">Verifying the account and multi-factor authentication…</MessagePanel></AdminShell>;
  }
  if (stage === "dashboard-error") {
    return <AdminShell><MessagePanel title="Admin data unavailable">{error}<button className="admin-button" onClick={loadDashboard}>Retry</button><button className="admin-button admin-button-quiet" onClick={handleSignOut}>Sign out</button></MessagePanel></AdminShell>;
  }
  if (stage === "login") {
    return (
      <AdminShell>
        <form className="admin-auth-card" onSubmit={handleSignIn}>
          <div className="admin-mark"><ShieldCheck size={23} /></div>
          <span className="admin-eyebrow">Protected area</span>
          <h1>Admin sign in</h1>
          <p>Access is restricted to the verified PaperPilot administrator account.</p>
          <label>Email address<input type="email" value={ADMIN_EMAIL} readOnly autoComplete="username" /></label>
          <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label>
          {error && <p className="admin-alert" role="alert">{error}</p>}
          <button className="admin-button" type="submit">Verify and continue</button>
          <a className="admin-back-link" href={import.meta.env.BASE_URL}><ArrowLeft size={14} /> Back to website</a>
        </form>
      </AdminShell>
    );
  }
  if (stage === "verify" || stage === "enroll") {
    return (
      <AdminShell>
        <form className="admin-auth-card" onSubmit={verifyTotp}>
          <div className="admin-mark"><ShieldCheck size={23} /></div>
          <span className="admin-eyebrow">Two-step verification</span>
          <h1>{stage === "enroll" ? "Secure your account" : "Verify it’s you"}</h1>
          <p>{stage === "enroll" ? "Scan this QR code with an authenticator app, then enter its six-digit code." : "Enter the current six-digit code from your authenticator app."}</p>
          {stage === "enroll" && qrCode && <img className="admin-qr" src={qrCode} alt="Authenticator app setup QR code" />}
          {stage === "enroll" && <p className="admin-mfa-help">If you cannot scan the code, enter this setup key manually: <code>{totpSecret}</code></p>}
          <label>Authenticator code<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={verificationCode} onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, ""))} required /></label>
          {error && <p className="admin-alert" role="alert">{error}</p>}
          <button className="admin-button" type="submit" disabled={saving}>{saving ? "Verifying…" : "Verify code"}</button>
        </form>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <header className="admin-topbar">
        <a className="admin-brand" href={import.meta.env.BASE_URL}><img src={`${import.meta.env.BASE_URL}paperpilot-icon.png`} alt="" />PaperPilot <span>Admin</span></a>
        <div className="admin-account"><span>{ADMIN_EMAIL}</span><button className="admin-button admin-button-quiet" onClick={handleSignOut}><LogOut size={15} /> Sign out</button></div>
      </header>
      <main className="admin-main">
        <div className="admin-heading"><div><span className="admin-eyebrow">Control centre</span><h1>Website overview</h1><p>Manage public content, pricing, and site availability.</p></div><a className="admin-button admin-button-quiet" href={import.meta.env.BASE_URL}><ArrowLeft size={15} /> View website</a></div>
        {error && <p className="admin-alert" role="alert">{error}</p>}
        {message && <p className="admin-success" role="status"><Check size={15} />{message}</p>}

        <section className="admin-card">
          <div className="admin-card-heading"><div><span className="admin-card-icon"><BarChart3 size={18} /></span><div><h2>Visitor activity</h2><p>Unique browser sessions recorded over the last 30 days.</p></div></div><div className="admin-visit-actions"><b>{totalVisits.toLocaleString("en-IN")} visits</b><button className="admin-button admin-button-quiet" type="button" onClick={loadDashboard}><RefreshCw size={14} /> Refresh</button></div></div>
          <div className="admin-chart" role="img" aria-label="Daily visitor counts for the last 14 days">
            {chartDays.map((day) => (
              <div className="admin-chart-column" key={day.key} title={`${day.label}: ${day.count} visits`}>
                <span className="admin-chart-value">{day.count || ""}</span>
                <div className="admin-chart-track"><i style={{ height: `${day.count ? (day.count / maxVisits) * 100 : 0}%` }} /></div>
                <span className="admin-chart-label">{day.label}</span>
              </div>
            ))}
          </div>
          <p className="admin-footnote">Visits are counted once per browser tab session. This is lightweight, anonymous analytics—not a measure of unique people.</p>
        </section>

        <form className="admin-card" onSubmit={saveSettings}>
          <div className="admin-card-heading"><div><span className="admin-card-icon"><Save size={18} /></span><div><h2>Pricing and peak season</h2><p>Changes apply to the estimator and published prices.</p></div></div></div>
          <div className="admin-setting-grid">
            <NumberField label="Regular price per sheet (₹)" value={draft.pricing.regularPerSheet} onChange={(value) => updatePricing(setDraft, "regularPerSheet", value)} />
            <NumberField label="Peak price per sheet (₹)" value={draft.pricing.peakPerSheet} onChange={(value) => updatePricing(setDraft, "peakPerSheet", value)} />
            <NumberField label="Regular urgent fee (₹)" value={draft.pricing.regularUrgencyFee} onChange={(value) => updatePricing(setDraft, "regularUrgencyFee", value)} />
            <NumberField label="Peak urgent fee (₹)" value={draft.pricing.peakUrgencyFee} onChange={(value) => updatePricing(setDraft, "peakUrgencyFee", value)} />
          </div>
          <div className="admin-setting-grid">
            <PriorityFields title="Regular priority fee (₹)" value={draft.pricing.regularPriorityFee} onChange={(value) => updatePricing(setDraft, "regularPriorityFee", value)} />
            <PriorityFields title="Peak priority fee (₹)" value={draft.pricing.peakPriorityFee} onChange={(value) => updatePricing(setDraft, "peakPriorityFee", value)} />
          </div>
          <fieldset className="admin-months">
            <legend>Peak-season months</legend>
            <p>Selected months use peak prices; all other months use regular prices.</p>
            <div className="admin-month-grid">
              {MONTHS.map((month, index) => {
                const monthNumber = index + 1;
                const selected = draft.peakSeasonMonths.includes(monthNumber);
                return <label className={selected ? "is-selected" : ""} key={month}><input type="checkbox" checked={selected} onChange={() => setDraft((current) => ({ ...current, peakSeasonMonths: selected ? current.peakSeasonMonths.filter((value) => value !== monthNumber) : [...current.peakSeasonMonths, monthNumber].sort((a, b) => a - b) }))} />{month}</label>;
              })}
            </div>
          </fieldset>
          <button className="admin-button" type="submit" disabled={saving}><Save size={15} /> Save pricing</button>
        </form>

        <form className="admin-card" onSubmit={saveSettings}>
          <div className="admin-card-heading"><div><span className="admin-card-icon"><ShieldCheck size={18} /></span><div><h2>Temporary availability</h2><p>Show visitors a temporary closure notice while the admin remains accessible.</p></div></div></div>
          <label className="admin-toggle"><input type="checkbox" checked={draft.isSiteOffline} onChange={(event) => setDraft((current) => ({ ...current, isSiteOffline: event.target.checked }))} /><span><b>Temporarily close the website</b><small>Visitors will see the message below instead of the website.</small></span></label>
          <label className="admin-field admin-message-field">Closure message<textarea maxLength={300} value={draft.offlineMessage} onChange={(event) => setDraft((current) => ({ ...current, offlineMessage: event.target.value }))} required /></label>
          <button className="admin-button" type="submit" disabled={saving}><Save size={15} /> Save availability</button>
        </form>

        <section className="admin-card">
          <div className="admin-card-heading"><div><span className="admin-card-icon"><ImagePlus size={18} /></span><div><h2>Customer reviews</h2><p>Upload an image, enter the review, and publish it on the website.</p></div></div></div>
          <form className="admin-review-form" ref={reviewFormRef} onSubmit={submitReview}>
            <label className="admin-field">Customer name<input maxLength={80} value={reviewName} onChange={(event) => setReviewName(event.target.value)} required /></label>
            <label className="admin-field">Rating<select value={reviewRating} onChange={(event) => setReviewRating(event.target.value)}>{[5, 4, 3, 2, 1].map((rating) => <option value={rating} key={rating}>{rating} / 5</option>)}</select></label>
            <label className="admin-field admin-review-text">Review<textarea maxLength={1000} value={reviewText} onChange={(event) => setReviewText(event.target.value)} required /></label>
            <label className="admin-upload"><Upload size={17} />{reviewImage ? reviewImage.name : "Optional image (JPG, PNG, WebP; max 5 MB)"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setReviewImage(event.target.files?.[0] || null)} /></label>
            <button className="admin-button" type="submit" disabled={saving}><Upload size={15} /> Publish review</button>
          </form>
          <div className="admin-review-list">
            {reviews.length === 0 && <p className="admin-footnote">No customer reviews have been added yet.</p>}
            {reviews.map((review) => (
              <article className="admin-review-item" key={review.id}>
                <div><b>{review.customer_name}</b><span className="admin-review-stars" aria-label={`${review.rating} out of 5 stars`}>{Array.from({ length: review.rating }, (_, index) => <Star size={13} fill="currentColor" key={index} />)}</span><p>{review.review_text}</p>{review.image_path && <small>Image attached</small>}</div>
                <div className="admin-review-actions"><span className={review.is_published ? "admin-status-live" : "admin-status-hidden"}>{review.is_published ? "Published" : "Hidden"}</span><button type="button" className="admin-button admin-button-quiet" onClick={() => toggleReview(review)}>{review.is_published ? "Hide" : "Publish"}</button><button type="button" className="admin-icon-button" aria-label={`Delete ${review.customer_name}'s review`} onClick={() => deleteReview(review)}><Trash2 size={16} /></button></div>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className="admin-footer">Protected with email allowlisting, database access policies, and authenticator verification.</footer>
    </AdminShell>
  );
}

function updatePricing(setDraft, key, value) {
  setDraft((current) => ({ ...current, pricing: { ...current.pricing, [key]: value } }));
}

function NumberField({ label, value, onChange }) {
  return <label className="admin-field">{label}<input type="number" min="0" max="1000000" step="1" value={value} onChange={(event) => onChange(Number(event.target.value))} required /></label>;
}

function PriorityFields({ title, value, onChange }) {
  const [min, max] = value ? [value.min, value.max] : ["", ""];
  return (
    <fieldset className="admin-priority-fields">
      <legend>{title}</legend>
      <label className="admin-toggle"><input type="checkbox" checked={value != null} onChange={(event) => onChange(event.target.checked ? { min: 500, max: 1000 } : null)} /><span><small>Offer a fixed fee range</small></span></label>
      {value && <div className="admin-priority-inputs"><NumberField label="Minimum" value={min} onChange={(next) => onChange({ ...value, min: next })} /><NumberField label="Maximum" value={max} onChange={(next) => onChange({ ...value, max: next })} /></div>}
    </fieldset>
  );
}

function AdminShell({ children }) {
  return <div className="admin-shell"><div className="admin-ambient" />{children}</div>;
}

function MessagePanel({ title, children }) {
  return <section className="admin-auth-card"><div className="admin-mark"><ShieldCheck size={23} /></div><h1>{title}</h1><div className="admin-panel-message">{children}</div><a className="admin-back-link" href={import.meta.env.BASE_URL}><ArrowLeft size={14} /> Back to website</a></section>;
}

export default AdminPage;
