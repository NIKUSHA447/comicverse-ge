(() => {
  const $ = (id) => document.getElementById(id);
  const config = window.COMICVERSE_CONFIG || {};
  const configured = config.SUPABASE_URL && config.SUPABASE_ANON_KEY &&
    config.SUPABASE_URL.startsWith("https://") &&
    !config.SUPABASE_URL.includes("PASTE_") &&
    !config.SUPABASE_ANON_KEY.includes("PASTE_");
  let supabase = null;
  let mode = "login";
  let allComics = [];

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
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(name));
    const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
    return { email: "u-" + hash + "@comicverse-ge.com", username: name };
  };

  const makeCoverUrl = (path) => {
    if (!path) return "";
    if (/^https:\/\//i.test(path)) return path;
    return supabase.storage.from("comic-covers").getPublicUrl(path).data.publicUrl;
  };
  const renderComics = () => {
    const search = $("comicSearch").value.trim().toLocaleLowerCase();
    const genre = $("genreFilter").value;
    const sort = $("sortFilter").value;
    let items = allComics.filter(comic => {
      const matchesSearch = !search || (comic.title || "").toLocaleLowerCase().includes(search) ||
        (comic.description || "").toLocaleLowerCase().includes(search);
      return matchesSearch && (!genre || comic.genre === genre);
    });
    items.sort((a, b) => {
      if (sort === "title") return (a.title || "").localeCompare(b.title || "", "ka");
      const diff = new Date(a.created_at) - new Date(b.created_at);
      return sort === "oldest" ? diff : -diff;
    });
    const grid = $("comicGrid");
    grid.replaceChildren();
    items.forEach(comic => {
      const card = document.createElement("article");
      card.className = "comic-card";
      if (comic.reader_url) {
        card.tabIndex = 0;
        card.setAttribute("role", "link");
        card.style.cursor = "pointer";
        const openReader = () => window.open(comic.reader_url, "_blank", "noopener");
        card.addEventListener("click", openReader);
        card.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openReader();
          }
        });
      }
      const cover = document.createElement("div");
      cover.className = "comic-cover";
      const url = makeCoverUrl(comic.cover_path);
      if (url) {
        const img = document.createElement("img");
        img.src = url;
        img.alt = comic.title ? comic.title + " — ყდა" : "კომიქსის ყდა";
        img.loading = "lazy";
        img.onerror = () => { img.remove(); cover.classList.add("cover-missing"); cover.textContent = "COMICVERSE"; };
        cover.append(img);
      } else {
        cover.classList.add("cover-missing");
        cover.textContent = "COMICVERSE";
      }
      const info = document.createElement("div");
      info.className = "comic-info";
      if (comic.genre) {
        const tag = document.createElement("span");
        tag.className = "genre-tag";
        tag.textContent = comic.genre;
        info.append(tag);
      }
      const title = document.createElement("h3");
      title.textContent = comic.title || "უსათაურო კომიქსი";
      const desc = document.createElement("p");
      desc.textContent = comic.description || "აღწერა ჯერ დამატებული არ არის.";
      info.append(title, desc);
      card.append(cover, info);
      grid.append(card);
    });
    $("libraryStatus").textContent = items.length
      ? `ნაჩვენებია ${items.length} კომიქსი`
      : (allComics.length ? "შენი ძებნის შესაბამისი კომიქსი ვერ მოიძებნა." : "");
    $("emptyLibrary").classList.toggle("hidden", allComics.length !== 0);
    grid.classList.toggle("hidden", items.length === 0);
  };

  const uploadedSecretWars = {
    id: "secret-wars-ge",
    slug: "secret-wars-ge",
    title: "საიდუმლო ომები",
    description: "ქართულად ნათარგმნი კომიქსი • 12 გვერდი",
    genre: "Marvel",
    cover_path: "https://raw.githubusercontent.com/NIKUSHA447/comicverse-ge/main/%E1%83%9B%E1%83%90%E1%83%A0%E1%83%95%E1%83%94%E1%83%9A%E1%83%98/%E1%83%A7%E1%83%93%E1%83%90.png",
    created_at: "2026-12-30T00:00:00Z",
    reader_url: "https://nikusha447.github.io/comicverse-ge/%E1%83%9B%E1%83%90%E1%83%A0%E1%83%95%E1%83%94%E1%83%9A%E1%83%98/secret%20wars%20comic.html?v=20261230-2"
  };

  const loadComics = async () => {
    // Always show repository-hosted comics, even when auth/Supabase is unavailable.
    allComics = [uploadedSecretWars];
    const genres = [...new Set(allComics.map(c => c.genre).filter(Boolean))];
    const select = $("genreFilter");
    select.replaceChildren(new Option("ყველა ჟანრი", ""));
    genres.forEach(genre => select.add(new Option(genre, genre)));
    renderComics();

    if (!supabase) {
      $("libraryStatus").textContent = "ნაჩვენებია საჯარო კომიქსები.";
      return;
    }

    const { data, error } = await supabase.from("comics")
      .select("id, slug, title, description, genre, cover_path, created_at")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (!error && data?.length) {
      const known = new Set(allComics.map(c => c.slug));
      allComics = [...allComics, ...data.filter(c => !known.has(c.slug))];
    }
    const updatedGenres = [...new Set(allComics.map(c => c.genre).filter(Boolean))]
      .sort((a,b)=>a.localeCompare(b,"ka"));
    select.replaceChildren(new Option("ყველა ჟანრი", ""));
    updatedGenres.forEach(genre => select.add(new Option(genre, genre)));
    renderComics();
    if (error) $("libraryStatus").textContent = "ნაჩვენებია საჯარო კომიქსები. ანგარიშის სერვერთან კავშირი ვერ შედგა.";
  };

  const showSession = (user) => {
    $("authSection").classList.add("hidden");
    $("librarySection").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");
    $("userName").textContent = user.user_metadata?.username || "მკითხველი";
  };
  const showAuth = () => {
    $("authSection").classList.remove("hidden");
    $("librarySection").classList.remove("hidden");
    $("logoutBtn").classList.add("hidden");
  };

  loadComics();

  $("loginTab").addEventListener("click", () => setMode("login"));
  $("signupTab").addEventListener("click", () => setMode("signup"));
  $("comicSearch").addEventListener("input", renderComics);
  $("genreFilter").addEventListener("change", renderComics);
  $("sortFilter").addEventListener("change", renderComics);

  $("authForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!configured || !supabase) {
      setMessage("საიტის მფლობელმა ჯერ Supabase უნდა დააკავშიროს.");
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
          email: identity.email, password, options: { data: { username: identity.username } }
        });
        if (error) throw error;
        if (data.session) showSession(data.user);
        else setMessage("ანგარიში შეიქმნა. ელფოსტის დადასტურება გამორთული უნდა იყოს Supabase-ში.");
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
    loadComics();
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