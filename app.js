
(() => {
  const CLASSES = [
    "1 Al Farabi",
    "1 Al Battani",
    "1 Al Razzi",
    "1 Ibnu Sina",
    "1 Ibnu Batutta",
    "1 Ibnu Khaldun",
    "1 Ibnu Wafid"
  ];

  const ELEMENTS = [
    "Penyayang",
    "Berdaya Tahan",
    "Berupaya Memimpin",
    "Warganegara Aktif"
  ];

  const cfg = window.APP_CONFIG || {};

  const configured =
    cfg.SUPABASE_URL &&
    cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_URL.startsWith("MASUKKAN_") &&
    !cfg.SUPABASE_ANON_KEY.startsWith("MASUKKAN_");

  const db = configured
    ? window.supabase.createClient(
        cfg.SUPABASE_URL,
        cfg.SUPABASE_ANON_KEY
      )
    : null;

  const $ = id => document.getElementById(id);

  const today = new Date();

  const localDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  const esc = s =>
    String(s ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));

  const dateLabel = d =>
    d
      ? new Date(d + "T00:00:00").toLocaleDateString(
          "ms-MY",
          { day: "2-digit", month: "long", year: "numeric" }
        )
      : "-";

  // BORANG GURU
  function initTeacher() {
    if (!$("reportForm")) return;

    $("reportDate").value = localDate;

    $("reportTime").value =
      `${String(today.getHours()).padStart(2, "0")}:${String(today.getMinutes()).padStart(2, "0")}`;

    // Buang ruangan Nama guru lama jika masih ada

    CLASSES.forEach(c =>
      $("className").add(new Option(c, c))
    );

    ELEMENTS.forEach(e => {
      const label = document.createElement("label");
      label.className = "check";

      label.innerHTML =
        `<input type="checkbox" value="${esc(e)}"><span>${esc(e)}</span>`;

      $("elements").append(label);
    });

    // MUAT NAIK GAMBAR
    $("photos").addEventListener("change", () => {
      const files = [...$("photos").files];

      $("photoPreview").innerHTML = "";

      if (files.length > 4) {
        $("photos").value = "";
        $("formMessage").textContent =
          "Sila pilih maksimum 4 gambar sahaja.";
        return;
      }

      for (const f of files) {
        if (
          !["image/jpeg", "image/png"].includes(f.type) ||
          f.size > 5 * 1024 * 1024
        ) {
          $("photos").value = "";
          $("photoPreview").innerHTML = "";
          $("formMessage").textContent =
            "Gambar mestilah JPG/PNG dan tidak melebihi 5 MB setiap satu.";
          return;
        }

        const img = document.createElement("img");
        img.alt = f.name;
        img.src = URL.createObjectURL(f);

        $("photoPreview").append(img);
      }

      $("formMessage").textContent = "";
    });

    // HANTAR LAPORAN
    $("reportForm").addEventListener("submit", async e => {
      e.preventDefault();

      const msg = $("formMessage");
      const btn = $("submitBtn");

      if (!db) {
        msg.textContent =
          "Sistem belum disambungkan. Sila semak config.js dan Supabase.";
        msg.className = "message error";
        return;
      }

      const namaGuru = $("preparedBy").value.trim();

      if (!namaGuru) {
        msg.textContent =
          "Sila lengkapkan ruangan Disediakan oleh.";
        msg.className = "message error";
        return;
      }

      if (!$("className").value) {
        msg.textContent = "Sila pilih kelas.";
        msg.className = "message error";
        return;
      }

      const selected = [
        ...document.querySelectorAll("#elements input:checked")
      ].map(x => x.value);

      if (!selected.length) {
        msg.textContent =
          "Sila pilih sekurang-kurangnya satu elemen teras karakter.";
        msg.className = "message error";
        return;
      }

      const files = [...$("photos").files];

      if (files.length > 4) {
        msg.textContent = "Maksimum 4 gambar sahaja.";
        return;
      }

      btn.disabled = true;
      btn.textContent = "Sedang menghantar...";

      try {
        const id = crypto.randomUUID();
        const paths = [];

        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          const ext = f.type === "image/png" ? "png" : "jpg";
          const path = `${id}/${i + 1}.${ext}`;

          const { error } = await db.storage
            .from("character-photos")
            .upload(path, f, {
              contentType: f.type,
              upsert: false
            });

          if (error) throw error;

          paths.push(path);
        }

        // SATU NAMA UNTUK KEDUA-DUA MEDAN DATABASE
const payload = {
  id,
  report_date: $("reportDate").value,
  report_time: $("reportTime").value,
  class_name: $("className").value,
  core_elements: selected,
  activity_notes: $("activity").value.trim(),
  image_paths: paths,
  prepared_by: namaGuru,
  teacher_name: namaGuru
};
        const { error } = await db
          .from("character_reports")
          .insert(payload);

        if (error) throw error;

        $("reportForm").reset();

        $("reportDate").value = localDate;

        $("reportTime").value =
          `${String(today.getHours()).padStart(2, "0")}:${String(today.getMinutes()).padStart(2, "0")}`;

        $("photoPreview").innerHTML = "";

        msg.textContent =
          "Laporan berjaya dihantar. Terima kasih.";

        msg.className = "message success";

      } catch (err) {
        msg.textContent =
          `Laporan tidak berjaya dihantar: ${err.message || "Sila cuba lagi."}`;

        msg.className = "message error";

      } finally {
        btn.disabled = false;
        btn.textContent = "Hantar laporan";
      }
    });
  }

  // DASHBOARD PENYELARAS
  function initCoordinator() {
    if (!$("loginForm")) return;

    $("filterDate").value = localDate;

    $("loginForm").addEventListener("submit", async e => {
      e.preventDefault();

      if (!db) {
        $("loginMessage").textContent =
          "Sistem belum disambungkan. Lengkapkan config.js.";
        return;
      }

      const { error } = await db.auth.signInWithPassword({
        email: $("email").value,
        password: $("password").value
      });

      if (error) {
        $("loginMessage").textContent =
          "Log masuk tidak berjaya. Semak e-mel dan kata laluan.";
        return;
      }

      showDashboard();
    });

    $("logoutBtn").addEventListener("click", async () => {
      await db.auth.signOut();
      $("dashboard").hidden = true;
      $("loginPanel").hidden = false;
    });

    $("filterDate").addEventListener("change", loadReports);

    $("closeModal").addEventListener("click", () => {
      $("reportModal").hidden = true;
    });

  
$("printBtn").addEventListener("click", () => {
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    alert("Sila benarkan pop-up untuk mencetak laporan.");
    return;
  }

  const reportContent = $("reportDetail").innerHTML;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="ms">
    <head>
      <meta charset="UTF-8">
      <title>Laporan Program Pembentukan Karakter</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          color: #17324a;
          margin: 15mm;
          font-size: 12pt;
        }

        .print-sheet {
          width: 100%;
        }

        h2, h3 {
          text-align: center;
        }

        h2 { font-size: 17pt; }
        h3 { font-size: 13pt; }

        hr {
          margin: 20px 0;
        }

        .detail-grid {
          display: grid;
          grid-template-columns: 175px 1fr;
          gap: 12px 14px;
          margin-top: 20px;
        }

        .notes {
          line-height: 1.6;
        }

        .detail-photos {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          margin: 12px 0;
        }

        .detail-photos img {
          max-width: 48%;
          max-height: 220px;
          object-fit: contain;
        }

        .signature {
          margin-top: 40px;
        }

        @media print {
          body { margin: 15mm; }
        }
      </style>
    </head>
    <body>
      ${reportContent}
    </body>
    </html>
  `);

  printWindow.document.close();

  printWindow.onload = () => {
    const images = [...printWindow.document.images];

    Promise.all(images.map(img =>
      img.complete
        ? Promise.resolve()
        : new Promise(resolve => {
            img.onload = resolve;
            img.onerror = resolve;
          })
    )).then(() => {
      printWindow.focus();
      printWindow.print();
    });
  };
});


    db?.auth.getSession().then(({ data }) => {
      if (data.session) showDashboard();
    });
  }

  async function showDashboard() {
    $("loginPanel").hidden = true;
    $("dashboard").hidden = false;
    await loadReports();
  }

  // MUAT DATA LAPORAN
  async function loadReports() {
    const date = $("filterDate").value;

    if (!date || !db) return;

    $("classStatus").innerHTML =
      "<p class='muted'>Memuatkan...</p>";

    $("reportsList").innerHTML = "";

    const { data: reports, error } = await db
      .from("character_reports")
      .select("*")
      .eq("report_date", date)
      .order("report_time");

    if (error) {
      $("classStatus").textContent =
        "Tidak dapat memuatkan data: " + error.message;
      return;
    }

    const byClass = new Map(
      (reports || []).map(r => [r.class_name, r])
    );

    $("sentCount").textContent = byClass.size;
    $("missingCount").textContent =
      CLASSES.length - byClass.size;
    $("totalCount").textContent = CLASSES.length;

    $("classStatus").innerHTML = CLASSES.map(c => `
      <div class="status-row">
        <span>${esc(c)}</span>
        <span class="pill ${byClass.has(c) ? "sent" : "missing"}">
          ${byClass.has(c) ? "Sudah hantar" : "Belum hantar"}
        </span>
      </div>
    `).join("");

    $("reportsList").innerHTML = reports?.length
      ? reports.map(r => `
          <article class="report-row">
            <div>
              <b>${esc(r.class_name)}</b>
              <small>
                ${esc(r.report_time)} ·
${esc(r.prepared_by)}
</small>
            </div>
            <button class="secondary view-btn"
              data-id="${esc(r.id)}">
              Lihat laporan
            </button>
          </article>
        `).join("")
      : "<p class='muted'>Belum ada laporan diterima pada tarikh ini.</p>";

    document.querySelectorAll(".view-btn").forEach(b => {
      b.addEventListener("click", () => {
        openReport(reports.find(r => r.id === b.dataset.id));
      });
    });
  }

  // PAPARAN TERPERINCI LAPORAN
  async function openReport(r) {
    if (!r) return;

    const urls = [];

    for (const path of (r.image_paths || [])) {
      const { data, error } = await db.storage
        .from("character-photos")
        .createSignedUrl(path, 3600);

      if (!error) urls.push(data.signedUrl);
    }

    $("reportDetail").innerHTML = `
      <div class="print-sheet">

        <h2>PELAKSANAAN PROGRAM PEMBENTUKAN KARAKTER (15 MINIT)</h2>

        <h3>SEKOLAH MENENGAH</h3>

        <hr>

        <div class="detail-grid">

          <b>Tarikh</b>
          <span>${dateLabel(r.report_date)}</span>

          <b>Masa</b>
          <span>${esc(r.report_time)}</span>

          <b>Tingkatan / Kelas</b>
          <span>${esc(r.class_name)}</span>

          <b>Elemen Teras Karakter</b>
          <span>${(r.core_elements || []).map(esc).join(", ")}</span>

          <b>Catatan Aktiviti</b>
          <span class="notes">${esc(r.activity_notes).replace(/\n/g, "<br>")}</span>

          <b>Disediakan oleh</b>
          <span>${esc(r.prepared_by)}</span>

        </div>

        ${urls.length ? `
          <h3>Gambar aktiviti</h3>
          <div class="detail-photos">
            ${urls.map((u, i) => `
              <img src="${u}" alt="Gambar aktiviti ${i + 1}">
            `).join("")}
          </div>
        ` : ""}


      </div>
    `;

    $("reportModal").hidden = false;
  }

  initTeacher();
  initCoordinator();

})();
