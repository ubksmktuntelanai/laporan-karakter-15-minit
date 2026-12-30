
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

const dateLabel = d => {
  if (!d) return "-";

  const tarikh = new Date(d + "T00:00:00");

  return tarikh.toLocaleDateString("ms-MY", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  }) + " (" + tarikh.toLocaleDateString("ms-MY", {
    weekday: "long"
  }) + ")";
};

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
        @page {
          size: A4 portrait;
          margin: 10mm;
        }

        * {
          box-sizing: border-box;
        }

        body {
          font-family: Arial, sans-serif;
          color: #17324a;
          margin: 0;
          font-size: 10pt;
        }

        .print-sheet {
          width: 100%;
        }

        h2 {
          text-align: center;
          font-size: 15pt;
          margin: 0 0 8px;
        }

        h3 {
          text-align: center;
          font-size: 11pt;
          margin: 0 0 15px;
        }

        .report-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
        }

        .report-table th,
        .report-table td {
          border: 1px solid #526779;
          padding: 7px 9px;
          vertical-align: top;
          overflow-wrap: anywhere;
        }

        .report-table th {
          width: 27%;
          text-align: left;
          background: #edf2f6;
        }

        .notes-cell {
          height: 48mm;
        }

        .notes-content {
          min-height: 45mm;
          line-height: 1.5;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        
.detail-photos {
  display: grid !important;
  grid-template-columns: 35mm 35mm !important;
  grid-auto-flow: row !important;
  gap: 4mm;
  width: 74mm;
  justify-content: start;
  align-content: start;
  margin: 5px 0;
}

.detail-photos img {
  display: block;
  width: 35mm !important;
  height: 25mm !important;
  max-width: 35mm !important;
  max-height: 25mm !important;
  object-fit: contain;
  border: 1px solid #ccc;
}


        .report-footer {
          text-align: center;
          font-size: 9pt;
          font-weight: bold;
          margin-top: 12px;
          line-height: 1.5;
        }

        @media print {
          body {
            margin: 0;
          }

          .report-table,
          .report-table tr {
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      </style>
    </head>

    <body>
      ${reportContent}
    </body>
    </html>
  `);

  printWindow.document.close();

  printWindow.onload = async () => {
    const images = [...printWindow.document.images];

    await Promise.all(images.map(img => {
      if (img.complete) return Promise.resolve();

      return new Promise(resolve => {
        img.onload = resolve;
        img.onerror = resolve;
      });
    }));

    printWindow.focus();
    printWindow.print();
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
           <div style="display:flex; gap:8px; flex-wrap:wrap;">
  <button class="secondary view-btn"
    data-id="${esc(r.id)}">
    Lihat laporan
  </button>

  <button class="secondary delete-btn"
    data-id="${esc(r.id)}">
    Padam laporan
  </button>
</div>
          </article>
        `).join("")
      : "<p class='muted'>Belum ada laporan diterima pada tarikh ini.</p>";

    document.querySelectorAll(".view-btn").forEach(b => {
      b.addEventListener("click", () => {
        openReport(reports.find(r => r.id === b.dataset.id));
      });
    });
    document.querySelectorAll(".delete-btn").forEach(b => {
  b.addEventListener("click", async () => {
    const id = b.dataset.id;

    if (!confirm("Adakah Cikgu pasti mahu memadam laporan ini berserta gambarnya?")) {
      return;
    }

    const report = reports.find(r => r.id === id);
    if (!report) return;

    b.disabled = true;
    b.textContent = "Memadam...";

    try {
      const paths = report.image_paths || [];

      if (paths.length) {
        const { error: photoError } = await db.storage
          .from("character-photos")
          .remove(paths);

        if (photoError) throw photoError;
      }

      const { error } = await db
        .from("character_reports")
        .delete()
        .eq("id", id);

      if (error) throw error;

      alert("Laporan berjaya dipadam.");
      await loadReports();

    } catch (err) {
      alert("Gagal memadam: " + err.message);
      await loadReports();
    }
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

    if (!error && data?.signedUrl) {
      urls.push(data.signedUrl);
    }
  }

  $("reportDetail").innerHTML = `
    <div class="print-sheet">

     <h3>UNIT BIMBINGAN DAN KAUNSELING</h3>
<h3>SMK TUN TELANAI</h3>
<h2>PELAKSANAAN PROGRAM PEMBENTUKAN KARAKTER (15 MINIT)</h2>

      <table class="report-table">
        <tr>
          <th>Tarikh</th>
          <td>${dateLabel(r.report_date)}</td>
        </tr>

        <tr>
          <th>Masa</th>
          <td>${esc(r.report_time || "")}</td>
        </tr>

        <tr>
          <th>Tingkatan / Kelas</th>
          <td>${esc(r.class_name || "")}</td>
        </tr>

        <tr>
          <th>Elemen Teras Karakter</th>
         <td>
  ${ELEMENTS.map(e =>
    `${(r.core_elements || []).includes(e) ? "✔️" : "□"} ${esc(e)}`
  ).join("<br>")}
</td>
        </tr>

        <tr>
          <th>Catatan Aktiviti</th>
          <td class="notes-cell">
            <div class="notes-content">${esc(r.activity_notes || "")}</div>
          </td>
        </tr>

        <tr>
          <th>Gambar Aktiviti</th>
          <td>
            ${
              urls.length
                ? `<div class="detail-photos">
                    ${urls.slice(0, 4).map((u, i) => `
                      <img src="${u}" alt="Gambar aktiviti ${i + 1}">
                    `).join("")}
                  </div>`
                : "Tiada gambar dilampirkan."
            }
          </td>
        </tr>

        <tr>
          <th>Disediakan oleh</th>
          <td>${esc(r.prepared_by || r.teacher_name || "")}</td>
        </tr>
      </table>


    </div>
  `;

  $("reportModal").hidden = false;
}
    initTeacher();
  initCoordinator();
})();
