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
    $("confirmWrap").classList.toggle("hidden", mode !== "signup");
    $("password").autocomplete = mode === "signup" ? "new-password" : "current-password";
    $("submitBtn").innerHTML = mode === "login" ? 'შესვლა <span>→</span>' : 'ანგარიშის შექმნა <span>→</span>';
    setMessage("");
  };
  const showSession = (user) => {
    $("authSection").classList.add("hidden");
    $("librarySection").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");
    $("userEmail").textContent = user.email || "მკითხველი";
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
      setMessage("რეგისტრაციის ჩასართავად ჯერ Supabase უნდა დაუკავშირო. ნახე README ინსტრუქცია.");
      return;
    }
    const email = $("email").value.trim();
    const password = $("password").value;
    const button = $("submitBtn");
    button.disabled = true;
    setMessage(mode === "login" ? "მიმდინარეობს შესვლა..." : "იქმნება ანგარიში...");
    try {
      if (mode === "signup") {
        if (password !== $("confirmPassword").value) throw new Error("პაროლები ერთმანეთს არ ემთხვევა.");
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session) showSession(data.user);
        else setMessage("ანგარიში შეიქმნა! შეამოწმე ელფოსტა და დაადასტურე რეგისტრაცია.", true);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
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
    $("connectionLabel").innerHTML = "<i></i> ავტორიზაცია მზადაა";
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