import './style.css';

// ============================================================================
// 1. PRIMITIVE TYPES (string, number, boolean)
// Deklarasi variabel eksplisit menggunakan tipe data primitif dasar TypeScript.
// ============================================================================
const STORAGE_KEY: string = 'manajer_tugas_kuliah_v1';
const BATAS_PANJANG_JUDUL: number = 120;
let sedangModeEdit: boolean = false;
let idTugasDiedit: number | null = null;

// ============================================================================
// 2. TYPE ALIAS & UNION TYPE
// Membatasi nilai yang valid untuk status dan tingkat prioritas tugas.
// ============================================================================
type StatusTugas = 'Belum Selesai' | 'Selesai';
type Prioritas = 'Rendah' | 'Sedang' | 'Tinggi';
type FilterStatus = 'Semua' | StatusTugas;
type FilterPrioritas = 'Semua' | Prioritas;

// ============================================================================
// 3. INTERFACE
// Kontrak struktur data untuk setiap item tugas kuliah.
// ============================================================================
interface TugasKuliah {
  id: number;
  mataKuliah: string;
  judulTugas: string;
  deadline: string;
  status: StatusTugas;
  prioritas: Prioritas;
  selesai: boolean;
}

// ============================================================================
// 4. ENVIRONMENT VARIABLES (Vite)
// Membaca variabel publik berawalan VITE_ untuk ditampilkan di header & footer.
// Catatan keamanan: variabel rahasia/API key sensitif TIDAK boleh diakses,
// dicatat (log), ataupun ditampilkan di kode frontend.
// ============================================================================
const APP_TITLE: string =
  (import.meta.env.VITE_APP_TITLE as string | undefined)?.trim() || 'Manajer Tugas Kuliah';
const APP_VERSION: string =
  (import.meta.env.VITE_APP_VERSION as string | undefined)?.trim() || '1.0.0';

// ============================================================================
// 5. SIMPLE GENERICS (Penyimpanan Lokal / localStorage)
// Fungsi generik <T> yang dapat digunakan kembali untuk berbagai tipe data.
// ============================================================================
function simpanKeStorage<T>(key: string, data: T): void {
  localStorage.setItem(key, JSON.stringify(data));
}

function ambilDariStorage<T>(key: string, defaultValue: T): T {
  const dataTersimpan: string | null = localStorage.getItem(key);
  if (dataTersimpan === null) {
    return defaultValue;
  }

  try {
    return JSON.parse(dataTersimpan) as T;
  } catch {
    return defaultValue;
  }
}

// ============================================================================
// 6. TYPED ARRAY & STATE APLIKASI
// Menyimpan seluruh daftar tugas dalam array bertipe TugasKuliah[].
// ============================================================================
function dapatkanTanggalRelatif(selisihHari: number): string {
  const tanggal = new Date();
  tanggal.setDate(tanggal.getDate() + selisihHari);
  const tahun: number = tanggal.getFullYear();
  const bulan: string = String(tanggal.getMonth() + 1).padStart(2, '0');
  const hari: string = String(tanggal.getDate()).padStart(2, '0');
  return `${tahun}-${bulan}-${hari}`;
}

const CONTOH_TUGAS_AWAL: TugasKuliah[] = [
  {
    id: 1,
    mataKuliah: 'Pengembangan Aplikasi Web',
    judulTugas: 'Implementasi CRUD TypeScript & Vite',
    deadline: dapatkanTanggalRelatif(2),
    status: 'Belum Selesai',
    prioritas: 'Tinggi',
    selesai: false,
  },
  {
    id: 2,
    mataKuliah: 'Basis Data Lanjut',
    judulTugas: 'Normalisasi Skema ERD dan Query SQL',
    deadline: dapatkanTanggalRelatif(5),
    status: 'Belum Selesai',
    prioritas: 'Sedang',
    selesai: false,
  },
  {
    id: 3,
    mataKuliah: 'Rekayasa Perangkat Lunak',
    judulTugas: 'Ringkasan Dokumen SRS & Use Case',
    deadline: dapatkanTanggalRelatif(-1),
    status: 'Selesai',
    prioritas: 'Rendah',
    selesai: true,
  },
];

let daftarTugas: TugasKuliah[] = ambilDariStorage<TugasKuliah[]>(STORAGE_KEY, CONTOH_TUGAS_AWAL);

// ============================================================================
// REFERENSI ELEMEN DOM
// ============================================================================
const headerTitleEl = document.querySelector<HTMLElement>('#header-title')!;
const headerVersionEl = document.querySelector<HTMLElement>('#header-version')!;
const footerTitleEl = document.querySelector<HTMLElement>('#footer-title')!;
const footerVersionEl = document.querySelector<HTMLElement>('#footer-version')!;

const statTotalEl = document.querySelector<HTMLElement>('#stat-total')!;
const statPendingEl = document.querySelector<HTMLElement>('#stat-pending')!;
const statDoneEl = document.querySelector<HTMLElement>('#stat-done')!;
const listCountEl = document.querySelector<HTMLElement>('#list-count')!;

const formCardEl = document.querySelector<HTMLElement>('.form-card')!;
const formHeadingEl = document.querySelector<HTMLElement>('#form-heading')!;
const formHintEl = document.querySelector<HTMLElement>('#form-mode-hint')!;
const taskFormEl = document.querySelector<HTMLFormElement>('#task-form')!;
const inputMatkulEl = document.querySelector<HTMLInputElement>('#input-matkul')!;
const inputJudulEl = document.querySelector<HTMLInputElement>('#input-judul')!;
const inputDeadlineEl = document.querySelector<HTMLInputElement>('#input-deadline')!;
const inputPrioritasEl = document.querySelector<HTMLSelectElement>('#input-prioritas')!;
const formErrorEl = document.querySelector<HTMLElement>('#form-error')!;
const btnSubmitEl = document.querySelector<HTMLButtonElement>('#btn-submit')!;
const btnCancelEditEl = document.querySelector<HTMLButtonElement>('#btn-cancel-edit')!;

const searchInputEl = document.querySelector<HTMLInputElement>('#search-input')!;
const filterStatusEl = document.querySelector<HTMLSelectElement>('#filter-status')!;
const filterPrioritasEl = document.querySelector<HTMLSelectElement>('#filter-prioritas')!;
const taskListEl = document.querySelector<HTMLElement>('#task-list')!;

// ============================================================================
// FUNGSI BANTU PEMFORMATAN & VALIDASI
// ============================================================================
function terapkanIdentitasAplikasi(): void {
  document.title = `${APP_TITLE} — v${APP_VERSION}`;
  headerTitleEl.textContent = APP_TITLE;
  headerVersionEl.textContent = `v${APP_VERSION}`;
  footerTitleEl.textContent = APP_TITLE;
  footerVersionEl.textContent = APP_VERSION;
}

function formatTanggalIndonesia(tanggalIso: string): string {
  if (!tanggalIso) return '-';
  const bagian = tanggalIso.split('-').map(Number);
  if (bagian.length !== 3 || bagian.some(Number.isNaN)) {
    return tanggalIso;
  }

  const tanggal = new Date(bagian[0], bagian[1] - 1, bagian[2]);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(tanggal);
}

function cekTerlambat(tanggalIso: string, selesai: boolean): boolean {
  if (selesai || !tanggalIso) return false;
  const hariIniIso: string = dapatkanTanggalRelatif(0);
  return tanggalIso < hariIniIso;
}

function tampilkanPesanError(pesan: string): void {
  formErrorEl.textContent = pesan;
  formErrorEl.classList.remove('hidden');
}

function sembunyikanPesanError(): void {
  formErrorEl.textContent = '';
  formErrorEl.classList.add('hidden');
}

function aturFormDefault(): void {
  sedangModeEdit = false;
  idTugasDiedit = null;
  taskFormEl.reset();
  inputDeadlineEl.value = dapatkanTanggalRelatif(1);
  inputPrioritasEl.value = 'Sedang';
  formCardEl.classList.remove('is-editing');
  formHeadingEl.textContent = 'Tambah Tugas Baru';
  formHintEl.classList.add('hidden');
  btnSubmitEl.textContent = 'Tambah Tugas';
  btnCancelEditEl.classList.add('hidden');
  sembunyikanPesanError();
}

// ============================================================================
// LOGIKA CRUD TUGAS KULIAH
// ============================================================================
function simpanDanRender(): void {
  simpanKeStorage<TugasKuliah[]>(STORAGE_KEY, daftarTugas);
  renderStatistik();
  renderDaftarTugas();
}

function tambahTugas(
  mataKuliah: string,
  judulTugas: string,
  deadline: string,
  prioritas: Prioritas
): void {
  const tugasBaru: TugasKuliah = {
    id: Date.now(),
    mataKuliah,
    judulTugas,
    deadline,
    status: 'Belum Selesai',
    prioritas,
    selesai: false,
  };

  daftarTugas = [tugasBaru, ...daftarTugas];
  simpanDanRender();
}

function perbaruiTugas(
  id: number,
  mataKuliah: string,
  judulTugas: string,
  deadline: string,
  prioritas: Prioritas
): void {
  daftarTugas = daftarTugas.map((tugas: TugasKuliah): TugasKuliah => {
    if (tugas.id !== id) {
      return tugas;
    }

    return {
      ...tugas,
      mataKuliah,
      judulTugas,
      deadline,
      prioritas,
    };
  });

  simpanDanRender();
}

function ubahStatusTugas(id: number): void {
  daftarTugas = daftarTugas.map((tugas: TugasKuliah): TugasKuliah => {
    if (tugas.id !== id) {
      return tugas;
    }

    const statusBaruSelesai: boolean = !tugas.selesai;
    const labelStatusBaru: StatusTugas = statusBaruSelesai ? 'Selesai' : 'Belum Selesai';

    return {
      ...tugas,
      selesai: statusBaruSelesai,
      status: labelStatusBaru,
    };
  });

  simpanDanRender();
}

function mulaiEditTugas(id: number): void {
  const targetTugas: TugasKuliah | undefined = daftarTugas.find(
    (tugas: TugasKuliah) => tugas.id === id
  );
  if (!targetTugas) return;

  sedangModeEdit = true;
  idTugasDiedit = targetTugas.id;

  inputMatkulEl.value = targetTugas.mataKuliah;
  inputJudulEl.value = targetTugas.judulTugas;
  inputDeadlineEl.value = targetTugas.deadline;
  inputPrioritasEl.value = targetTugas.prioritas;

  formCardEl.classList.add('is-editing');
  formHeadingEl.textContent = 'Ubah Tugas Kuliah';
  formHintEl.classList.remove('hidden');
  btnSubmitEl.textContent = 'Simpan Perubahan';
  btnCancelEditEl.classList.remove('hidden');
  sembunyikanPesanError();

  renderDaftarTugas();
  formCardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  inputMatkulEl.focus();
}

function hapusTugas(id: number): void {
  const targetTugas: TugasKuliah | undefined = daftarTugas.find(
    (tugas: TugasKuliah) => tugas.id === id
  );
  if (!targetTugas) return;

  const dikonfirmasi: boolean = window.confirm(
    `Apakah Anda yakin ingin menghapus tugas "${targetTugas.judulTugas}"?`
  );
  if (!dikonfirmasi) return;

  daftarTugas = daftarTugas.filter((tugas: TugasKuliah) => tugas.id !== id);

  if (sedangModeEdit && idTugasDiedit === id) {
    aturFormDefault();
  }

  simpanDanRender();
}

// ============================================================================
// RENDER STATISTIK & DAFTAR TUGAS
// ============================================================================
function renderStatistik(): void {
  const totalTugas: number = daftarTugas.length;
  const tugasSelesai: number = daftarTugas.filter((tugas: TugasKuliah) => tugas.selesai).length;
  const tugasBelumSelesai: number = totalTugas - tugasSelesai;

  statTotalEl.textContent = String(totalTugas);
  statPendingEl.textContent = String(tugasBelumSelesai);
  statDoneEl.textContent = String(tugasSelesai);
}

function dapatkanTugasTerfilter(): TugasKuliah[] {
  const kataKunci: string = searchInputEl.value.trim().toLowerCase();
  const statusDipilih = filterStatusEl.value as FilterStatus;
  const prioritasDipilih = filterPrioritasEl.value as FilterPrioritas;

  return daftarTugas.filter((tugas: TugasKuliah) => {
    const cocokKataKunci: boolean =
      kataKunci === '' ||
      tugas.mataKuliah.toLowerCase().includes(kataKunci) ||
      tugas.judulTugas.toLowerCase().includes(kataKunci);

    const cocokStatus: boolean =
      statusDipilih === 'Semua' || tugas.status === statusDipilih;

    const cocokPrioritas: boolean =
      prioritasDipilih === 'Semua' || tugas.prioritas === prioritasDipilih;

    return cocokKataKunci && cocokStatus && cocokPrioritas;
  });
}

function buatIkonCentang(): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '3');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');

  const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  polyline.setAttribute('points', '20 6 9 17 4 12');
  svg.appendChild(polyline);
  return svg;
}

function buatKartuTugas(tugas: TugasKuliah): HTMLElement {
  const artikel = document.createElement('article');
  artikel.className = 'task-item';
  if (tugas.selesai) {
    artikel.classList.add('is-done');
  }
  if (sedangModeEdit && idTugasDiedit === tugas.id) {
    artikel.classList.add('is-being-edited');
  }

  // Bagian kiri: tombol centang status + informasi tugas
  const mainWrap = document.createElement('div');
  mainWrap.className = 'task-main';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = tugas.selesai ? 'task-toggle checked' : 'task-toggle';
  toggleBtn.setAttribute(
    'aria-label',
    tugas.selesai
      ? `Tandai "${tugas.judulTugas}" belum selesai`
      : `Tandai "${tugas.judulTugas}" selesai`
  );
  toggleBtn.title = tugas.selesai ? 'Tandai Belum Selesai' : 'Tandai Selesai';
  if (tugas.selesai) {
    toggleBtn.appendChild(buatIkonCentang());
  }
  toggleBtn.addEventListener('click', () => ubahStatusTugas(tugas.id));

  const contentWrap = document.createElement('div');
  contentWrap.className = 'task-content';

  // Baris lencana (Mata Kuliah, Prioritas, Status)
  const badgesRow = document.createElement('div');
  badgesRow.className = 'task-badges';

  const courseBadge = document.createElement('span');
  courseBadge.className = 'badge badge-course';
  courseBadge.textContent = tugas.mataKuliah;

  const priorityBadge = document.createElement('span');
  priorityBadge.className = `badge badge-priority-${tugas.prioritas.toLowerCase()}`;
  priorityBadge.textContent = `Prioritas ${tugas.prioritas}`;

  const statusBadge = document.createElement('span');
  statusBadge.className = tugas.selesai
    ? 'badge badge-status-selesai'
    : 'badge badge-status-belum';
  statusBadge.textContent = tugas.status;

  badgesRow.append(courseBadge, priorityBadge, statusBadge);

  const titleEl = document.createElement('h3');
  titleEl.className = 'task-title';
  titleEl.textContent = tugas.judulTugas;

  const metaEl = document.createElement('div');
  metaEl.className = 'task-meta';

  const deadlineSpan = document.createElement('span');
  const terlambat: boolean = cekTerlambat(tugas.deadline, tugas.selesai);
  if (terlambat) {
    deadlineSpan.className = 'deadline-overdue';
    deadlineSpan.textContent = `Tenggat: ${formatTanggalIndonesia(tugas.deadline)} (Melewati batas waktu)`;
  } else {
    deadlineSpan.textContent = `Tenggat: ${formatTanggalIndonesia(tugas.deadline)}`;
  }

  metaEl.appendChild(deadlineSpan);
  contentWrap.append(badgesRow, titleEl, metaEl);
  mainWrap.append(toggleBtn, contentWrap);

  // Bagian kanan: tombol aksi Ubah & Hapus
  const actionsWrap = document.createElement('div');
  actionsWrap.className = 'task-actions';

  const toggleTextBtn = document.createElement('button');
  toggleTextBtn.type = 'button';
  toggleTextBtn.className = 'btn btn-sm btn-secondary';
  toggleTextBtn.textContent = tugas.selesai ? 'Buka Kembali' : 'Selesai';
  toggleTextBtn.addEventListener('click', () => ubahStatusTugas(tugas.id));

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn btn-sm btn-edit';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', () => mulaiEditTugas(tugas.id));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn btn-sm btn-delete';
  deleteBtn.textContent = 'Hapus';
  deleteBtn.addEventListener('click', () => hapusTugas(tugas.id));

  actionsWrap.append(toggleTextBtn, editBtn, deleteBtn);
  artikel.append(mainWrap, actionsWrap);

  return artikel;
}

function renderDaftarTugas(): void {
  const tugasTerfilter: TugasKuliah[] = dapatkanTugasTerfilter();
  listCountEl.textContent = `${tugasTerfilter.length} tugas`;
  taskListEl.replaceChildren();

  if (tugasTerfilter.length === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'empty-state';

    const emptyTitle = document.createElement('strong');
    const emptyDesc = document.createElement('p');

    if (daftarTugas.length === 0) {
      emptyTitle.textContent = 'Belum ada tugas kuliah tersimpan';
      emptyDesc.textContent = 'Gunakan formulir di samping untuk menambahkan tugas kuliah pertama Anda.';
    } else {
      emptyTitle.textContent = 'Tidak ada tugas yang cocok dengan filter';
      emptyDesc.textContent = 'Coba ubah kata kunci pencarian atau pilihan filter status dan prioritas.';
    }

    emptyBox.append(emptyTitle, emptyDesc);
    taskListEl.appendChild(emptyBox);
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const tugas of tugasTerfilter) {
    fragment.appendChild(buatKartuTugas(tugas));
  }
  taskListEl.appendChild(fragment);
}

// ============================================================================
// EVENT LISTENERS & INISIALISASI APLIKASI
// ============================================================================
taskFormEl.addEventListener('submit', (event: SubmitEvent) => {
  event.preventDefault();

  const mataKuliah: string = inputMatkulEl.value.trim();
  const judulTugas: string = inputJudulEl.value.trim();
  const deadline: string = inputDeadlineEl.value;
  const prioritas = inputPrioritasEl.value as Prioritas;

  if (!mataKuliah) {
    tampilkanPesanError('Nama mata kuliah wajib diisi.');
    inputMatkulEl.focus();
    return;
  }

  if (!judulTugas) {
    tampilkanPesanError('Judul tugas wajib diisi.');
    inputJudulEl.focus();
    return;
  }

  if (judulTugas.length > BATAS_PANJANG_JUDUL) {
    tampilkanPesanError(`Judul tugas maksimal ${BATAS_PANJANG_JUDUL} karakter.`);
    inputJudulEl.focus();
    return;
  }

  if (!deadline) {
    tampilkanPesanError('Tanggal deadline wajib dipilih.');
    inputDeadlineEl.focus();
    return;
  }

  if (sedangModeEdit && idTugasDiedit !== null) {
    perbaruiTugas(idTugasDiedit, mataKuliah, judulTugas, deadline, prioritas);
  } else {
    tambahTugas(mataKuliah, judulTugas, deadline, prioritas);
  }

  aturFormDefault();
});

btnCancelEditEl.addEventListener('click', () => {
  aturFormDefault();
  renderDaftarTugas();
});

searchInputEl.addEventListener('input', renderDaftarTugas);
filterStatusEl.addEventListener('change', renderDaftarTugas);
filterPrioritasEl.addEventListener('change', renderDaftarTugas);

function inisialisasiAplikasi(): void {
  terapkanIdentitasAplikasi();
  aturFormDefault();
  renderStatistik();
  renderDaftarTugas();
}

inisialisasiAplikasi();
