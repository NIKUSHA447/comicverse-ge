(() => {
  const $ = (id) => document.getElementById(id);
  const config = window.COMICVERSE_CONFIG || {};
  const configured = config.SUPABASE_URL && config.SUPABASE_ANON_KEY &&
    config.SUPABASE_URL.startsWith("https://") &&
    !config.SUPABASE_URL.includes("PASTE_") &&
    !config.SUPABASE_ANON_KEY.includes("PASTE_");
  let supabase = null;
  let mode = "login";

  const setMessage = (message, success = false) => {
    $("authMessage").textContent = message;
    $("authMessage").className = success ? "message success" : "message";
  };
  const setMode = (next) => {
    mode = next;
    $("loginTab").classList.toggle("active", mode === "login");
    $("signupTab").classList.toggle("active", mode === "signup");
    $("password").autocomplete = mode === "signup" ? "new-password" : "current-password";
    $("submitBtn").innerHTML = mode === "login" ? 'შესვლა <span>→</span>' : 'ანგარიშის შექმნა <span>→</span>';
    setMessage("");
  };
  const usernameToEmail = async (rawName) => {
    const name = rawName.trim().normalize("NFC").toLocaleLowerCase();
    if (!/^[\p{L}\p{N}_-]{3,20}$/u.test(name)) {
      throw new Error("სახელი უნდა იყოს 3–20 სიმბოლო და შეიცავდეს მხოლოდ ასოებს, ციფრებს, _ ან -.");
    }
    const bytes = new TextEncoder().encode(name);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
    // Supabase Auth uses an internal synthetic address; the player never enters an email.
    return { email: "u-" + hash + "@comicverse-ge.com", username: name };
  };
  const showSession = (user) => {
    $("authSection").classList.add("hidden");
    $("librarySection").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");
    $("userName").textContent = user.user_metadata?.username || "მკითხველი";
  };
  const showAuth = () => {
    $("authSection").classList.remove("hidden");
    $("librarySection").classList.add("hidden");
    $("logoutBtn").classList.add("hidden");
  };

  $("loginTab").addEventListener("click", () => setMode("login"));
  $("signupTab").addEventListener("click", () => setMode("signup"));
  $("authForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!configured || !supabase) {
      setMessage("საიტის მფლობელმა ჯერ Supabase უნდა დააკავშიროს და Email confirmation გამორთოს.");
      return;
    }
    const password = $("password").value;
    const button = $("submitBtn");
    button.disabled = true;
    setMessage(mode === "login" ? "მიმდინარეობს შესვლა..." : "იქმნება ანგარიში...");
    try {
      if (password.length < 8) throw new Error("პაროლი მინიმუმ 8 სიმბოლოსგან უნდა შედგებოდეს.");
      const identity = await usernameToEmail($("username").value);
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: identity.email,
          password,
          options: { data: { username: identity.username } }
        });
        if (error) throw error;
        if (data.session) showSession(data.user);
        else setMessage("ანგარიში შეიქმნა. მფლობელმა Supabase-ში Email confirmation უნდა გამორთოს, რომ ელფოსტა არ დაგჭირდეს.");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: identity.email, password });
        if (error) throw error;
        showSession(data.user);
      }
    } catch (error) {
      setMessage(error.message || "მოხდა შეცდომა. სცადე თავიდან.");
    } finally {
      button.disabled = false;
    }
  });
  $("logoutBtn").addEventListener("click", async () => {
    if (supabase) await supabase.auth.signOut();
    showAuth();
    setMessage("ანგარიშიდან გამოხვედი.", true);
  });

  if (configured && window.supabase?.createClient) {
    supabase = window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY);
    $("connectionLabel").innerHTML = "<i></i> ავტორიზაციის სერვერი დაკავშირებულია";
    $("connectionLabel").classList.add("ready");
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) showSession(data.session.user);
    });
    supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) showSession(session.user);
      else showAuth();
    });
  } else {
    $("connectionLabel").innerHTML = "<i></i> ავტორიზაცია დასაკავშირებელია";
  }
})();