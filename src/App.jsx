import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Users,
  Timer,
  BookOpen,
  Backpack,
  CheckCircle2,
  Circle,
  Clock,
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  SkipBack,
  AlertTriangle,
  ShieldAlert,
  Phone,
  MapPin,
  Bus,
  Music,
  Camera,
  FileText,
  Sparkles,
  Heart,
  Plus,
  Trash2,
  Download,
  Upload,
  Sun,
  Moon,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Check,
  Copy,
  Search,
  Volume2,
  VolumeX,
  Compass,
  MessageSquare,
  X,
  Info,
  Flame,
  Presentation,
  Maximize2,
  Minimize2,
  Eye,
  EyeOff,
  Share2,
  Edit3,
  ArrowRight,
  RefreshCw,
  Layers,
  Award,
  Lock,
  LogOut,
  UserCheck,
  Wifi,
  WifiOff,
  Activity,
  KeyRound,
  ShieldCheck,
  Link2,
  Radio,
  Globe,
  Cloud,
  Zap,
  Send
} from 'lucide-react';

// ============================================================================
// 1. MASTER DATA & KONSTANTA SPPN 2026 (VERSI 2 + MULTI-PERAN REALTIME)
// ============================================================================

const STORAGE_KEY_V2 = 'sppn_2026_planner_v2_data';
const STORAGE_KEY_V1 = 'sppn_2026_planner_marker_v1';
const STORAGE_KEY_SESSION = 'sppn_2026_v2_auth_session';
const STORAGE_KEY_SHARED = 'sppn_2026_v2_shared_team_db';
const STORAGE_KEY_SYNC_CFG = 'sppn_2026_v2_sync_config';
const REALTIME_CHANNEL_NAME = 'sppn_2026_realtime_team_channel';

// ============================================================================
// KONEKTOR CLOUD & VERCEL (Auto-Detect Env Var / Config 1 Baris)
// ============================================================================
// Opsi 1 (Rekomendasi): Tempel URL Firebase di DEFAULT_CLOUD_DB_URL sebelum push ke Vercel,
// atau atur di Vercel Environment Variables (REACT_APP_FIREBASE_DB_URL / NEXT_PUBLIC_FIREBASE_DB_URL).
// Opsi 2 (Tanpa Edit Kode): Deploy langsung ke Vercel, lalu hubungkan lewat menu "Live Lokal" di aplikasi!
const readSafeEnv = (keys, fallback = '') => {
  try {
    if (typeof window !== 'undefined' && window.__SPPN_CONFIG__) {
      for (const k of keys) {
        if (window.__SPPN_CONFIG__[k]) return String(window.__SPPN_CONFIG__[k]).trim();
      }
    }
  } catch {
    // Abaikan jika window config tidak tersedia
  }
  try {
    if (typeof process !== 'undefined' && process.env) {
      for (const k of keys) {
        if (process.env[k]) return String(process.env[k]).trim();
      }
    }
  } catch {
    // Abaikan pada environment browser murni
  }
  return fallback;
};

const DEFAULT_CLOUD_DB_URL = readSafeEnv(
  ['REACT_APP_FIREBASE_DB_URL', 'NEXT_PUBLIC_FIREBASE_DB_URL', 'FIREBASE_DB_URL'],
  ''
);
const DEFAULT_ROOM_CODE = readSafeEnv(
  ['REACT_APP_ROOM_CODE', 'NEXT_PUBLIC_ROOM_CODE', 'ROOM_CODE'],
  'SPPN2026'
);

const FIREBASE_RULES_TEMPLATE = `{
  "rules": {
    "sppn_rooms": {
      ".read": true,
      ".write": true
    }
  }
}`;

// Daftar 7 Peran Akses & Hak Edit (Role-Based Access Control)
const TEAM_ROLES = [
  {
    id: 'koordinator',
    label: 'Koordinator / Admin',
    pic: 'Sdra. Michael Evan',
    desc: 'Akses penuh seluruh divisi, pengaturan Cloud Sync, & kelola PIN peran.',
    editable: ['all'],
    badge: 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-400/40'
  },
  {
    id: 'musik',
    label: 'Musik & Choir',
    pic: 'Sdra. Alex & Sdra. Filipo',
    desc: 'Kelola progres Musik/Choir, hafalan kidung wajib, & edit slide PPT Kidung.',
    editable: ['musicChoir', 'hymnsPpt'],
    badge: 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-400/40'
  },
  {
    id: 'gt',
    label: 'Tim GT',
    pic: 'Sdra. Wahyu Simbolon & 7 Sdra/i',
    desc: 'Kelola daftar anggota & kesiapan Tim GT (koordinasi Sdri. Agnes).',
    editable: ['gt'],
    badge: 'bg-purple-500/20 text-purple-800 dark:text-purple-300 border-purple-400/40'
  },
  {
    id: 'corner',
    label: 'FTT Corner & Piket',
    pic: 'Tim Booth FTT Corner',
    desc: 'Kelola 5 materi FTT Corner (Poster–Form) & jadwal piket jaga booth.',
    editable: ['fttCorner', 'cornerRoster'],
    badge: 'bg-orange-500/20 text-orange-800 dark:text-orange-300 border-orange-400/40'
  },
  {
    id: 'kamera',
    label: 'Kamera & Dokumentasi',
    pic: 'Sdra. Calvin F & Sdra. Juan',
    desc: 'Kelola checklist kesiapan peralatan & jadwal dokumentasi.',
    editable: ['camera'],
    badge: 'bg-sky-500/20 text-sky-800 dark:text-sky-300 border-sky-400/40'
  },
  {
    id: 'kesaksian',
    label: 'Tim Kesaksian',
    pic: '1 Saudara & 2 Saudari',
    desc: 'Kelola nama pembicara, topik, & kesiapan kesaksian Sesi FTTI.',
    editable: ['testimonies'],
    badge: 'bg-rose-500/20 text-rose-800 dark:text-rose-300 border-rose-400/40'
  },
  {
    id: 'peserta',
    label: 'Peserta / Pemuda',
    pic: 'Peserta SPPN 2026',
    desc: 'Pantau progres FTTI secara live + penuh akses Packing, Berita, Doa & Timer.',
    editable: [],
    badge: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-400/30'
  }
];

const DEFAULT_ROLE_PINS = {
  koordinator: '2026',
  musik: '1111',
  gt: '2222',
  corner: '3333',
  kamera: '4444',
  kesaksian: '5555',
  peserta: '' // Tanpa PIN agar peserta umum langsung bisa masuk
};

const EMERGENCY_CONTACTS = [
  { name: 'Sdr. Naftali', phone: '0812-1962-5962', wa: '6281219625962', role: 'Panitia / Saudara' },
  { name: 'Sdr. Ronal', phone: '0821-5236-6545', wa: '6282152366545', role: 'Panitia / Saudara' },
  { name: 'Sdri. Wilsa', phone: '0852-1549-9495', wa: '6285215499495', role: 'Panitia / Saudari' },
  { name: 'Sdri. Anugrah', phone: '0896-7705-8259', wa: '6289677058259', role: 'Panitia / Saudari' }
];

const GROUP_STUDY_PHASES = [
  {
    id: 1,
    short: 'Doa-Baca',
    title: 'Fase 1: Doa-Baca Fondasi',
    durationSec: 10 * 60,
    minutes: 10,
    accent: 'from-blue-600 to-indigo-600',
    pill: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200',
    desc: 'Doa-baca judul berita, judul-judul Romawi, dan 1 ayat kunci agar para pemuda menangkap garis besar inti berita.'
  },
  {
    id: 2,
    short: 'Tukar Catatan',
    title: 'Fase 2: Tukar Catatan',
    durationSec: 15 * 60,
    minutes: 15,
    accent: 'from-emerald-600 to-teal-600',
    pill: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
    desc: 'Saling melengkapi catatan masing-masing dari sesi berita agar tidak ada poin atau beban penting yang terlewat.'
  },
  {
    id: 3,
    short: 'Outline',
    title: 'Fase 3: Membicarakan Outline',
    durationSec: 10 * 60,
    minutes: 10,
    accent: 'from-amber-500 to-orange-600',
    pill: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
    desc: 'Membicarakan secara urut berdasarkan outline (Romawi & sub-poin), dibagi rata sesuai jumlah anggota tim.'
  },
  {
    id: 4,
    short: 'Tanya & Doa',
    title: 'Fase 4: Tanya Jawab & Doa',
    durationSec: 10 * 60,
    minutes: 10,
    accent: 'from-purple-600 to-fuchsia-600',
    pill: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200',
    desc: 'Tanya jawab singkat mengenai penerapan praktis, ditutup dengan saling mendoakan dalam satu roh.'
  }
];

const INITIAL_SCHEDULE = [
  // Pra-SPPN (22-23 Des)
  { id: 'pra-1', day: 'pra', time: '22 Des', title: 'Keberangkatan Kloter 1 (FTTI)', category: 'transport', detail: 'Tim FTTI berangkat lebih awal ke Bandung. Bawa jas lengkap, dasi kotak, tumbler, dan perlengkapan FTT Corner.', status: 'todo', note: '' },
  { id: 'pra-2', day: 'pra', time: '22–23 Des', title: 'Setup FTT Corner & Koordinasi Teknis', category: 'ftti', detail: 'Cek Poster, Booklet, Video Profil, Kartu Minat, Form, serta koordinasi Choir (Sdra. Yosian & Gembala) & GT (Sdri. Agnes).', status: 'todo', note: '' },
  { id: 'pra-3', day: 'pra', time: '23 Des', title: 'Gladi Resik Choir, Kesaksian & Kamera', category: 'ftti', detail: 'Cek hafalan 2 kidung wajib (20 Abad Ini & S.603 bait 1, 2, 4), 1 Sdra & 2 Sdri kesaksian, serta posisi kamera.', status: 'todo', note: '' },

  // Kamis, 24 Des
  { id: 'd1-1', day: '24', time: '09.30', title: 'Kumpul Kloter 2 di Hall 3 Jakarta', category: 'transport', detail: 'Batas maksimal kumpul di Hall 3 Jakarta untuk Kloter 2.', status: 'todo', note: '' },
  { id: 'd1-2', day: '24', time: '10.30', title: 'Batas Tiba di Titik Kumpul Bus', category: 'transport', detail: 'Sudah berada di titik kumpul sesuai bus masing-masing (bit.ly/BusSPPN26). Bawa bekal makan siang pribadi!', status: 'todo', note: '' },
  { id: 'd1-3', day: '24', time: '11.00', title: 'Keberangkatan Bus → Hall 1 Bandung', category: 'transport', detail: 'Perjalanan Jakarta ke Jl. Katapang No. 11, Bandung. Makan siang mandiri selama perjalanan.', status: 'todo', note: '' },
  { id: 'd1-4', day: '24', time: '16.00–17.00', title: 'Tiba di Hall 1 Bandung & Daftar Ulang', category: 'general', detail: 'Registrasi, ambil Name Tag (wajib dipakai di area Balai Sidang), dan masuk kamar.', status: 'todo', note: '' },
  { id: 'd1-5', day: '24', time: '17.00–18.00', title: 'Briefing Tata Tertib', category: 'general', detail: 'Pengarahan tata tertib Balai Sidang, ruang makan Lt. 2, kamar, dan jadwal ketat SPPN.', status: 'todo', note: '' },
  { id: 'd1-6', day: '24', time: '18.00–19.00', title: 'Makan Malam & Pendampingan Pemuda', category: 'kamar', detail: 'Makan di lantai 2. FTTI peka mendampingi pemuda & saudara/i semester akhir.', status: 'todo', note: '' },
  { id: 'd1-7', day: '24', time: '19.00–20.00', title: 'Sesi 1: Saksi-Saksi', category: 'sesi', detail: 'Hadir 5 menit sebelumnya, HP silent, aktif mencatat! Kidung: NS 955 + S.15.', linkedBerita: 1, linkedHymns: ['ns955', 's15'], status: 'todo', note: '' },
  { id: 'd1-8', day: '24', time: '20.00–20.30', title: 'Grouping (Sesi 1)', category: 'grouping', detail: 'Group belajar sesuai pembagian tim Sport Hall 1–5.', status: 'todo', note: '' },
  { id: 'd1-9', day: '24', time: '20.30–21.00', title: 'Snack Time', category: 'general', detail: 'Berbaur lintas lokalitas & hall, saling menyuplai.', status: 'todo', note: '' },
  { id: 'd1-10', day: '24', time: '21.00–21.30', title: 'Istirahat & Persiapan Kamar', category: 'kamar', detail: 'Rapikan kamar, dilarang makan di dalam kamar, jaga ketenangan.', status: 'todo', note: '' },
  { id: 'd1-11', day: '24', time: '21.30–22.30', title: 'Penuntutan & Doa Malam Kamar (Malam 1)', category: 'kamar', detail: 'Sharing pengalaman selama pelatihan & sukacita yang didapat, lalu doa malam bersama.', status: 'todo', note: '' },

  // Jumat, 25 Des
  { id: 'd2-1', day: '25', time: '06.00–07.30', title: 'Penyegaran Pagi & Mandi', category: 'kamar', detail: 'Mandi cepat, rapikan tempat tidur, matikan lampu/AC, ketua kamar titip kunci di meja Tata Harian.', status: 'todo', note: '' },
  { id: 'd2-2', day: '25', time: '07.30–08.30', title: 'Makan Pagi & Pendampingan', category: 'kamar', detail: 'Ucapkan terima kasih, habiskan makanan, bersekutu bersama peserta lain.', status: 'todo', note: '' },
  { id: 'd2-3', day: '25', time: '08.30–10.00', title: 'Sesi 2: Pemberita Injil dan Kebenaran', category: 'sesi', detail: 'Kidung: K.665 (Suplaikan Kristus). Catat poin kunci untuk Grouping siang.', linkedBerita: 2, linkedHymns: ['k665'], status: 'todo', note: '' },
  { id: 'd2-4', day: '25', time: '10.00–10.30', title: 'Break Time (Snack)', category: 'general', detail: 'Gunakan waktu break untuk ke toilet & jaga booth FTT Corner.', status: 'todo', note: '' },
  { id: 'd2-5', day: '25', time: '10.30–12.00', title: 'Sesi 3: Imam-Imam yang Berjerih Lelah', category: 'sesi', detail: 'Kidung: K.657 (Menikmati Kristus sebagai Segala).', linkedBerita: 3, linkedHymns: ['k657'], status: 'todo', note: '' },
  { id: 'd2-6', day: '25', time: '12.00–13.30', title: 'Makan Siang & Pendampingan', category: 'kamar', detail: 'Peka terhadap pemuda/saudara-i semester akhir. Bagikan kenikmatan Berita 2 & 3.', status: 'todo', note: '' },
  { id: 'd2-7', day: '25', time: '13.30–15.15', title: 'Grouping (Sesi 2 & 3) — Alur 45 Menit', category: 'grouping', detail: 'Gunakan Smart Timer 45\' (10\' Doa-baca, 15\' Tukar catatan, 10\' Outline, 10\' Tanya jawab & doa).', status: 'todo', note: '' },
  { id: 'd2-8', day: '25', time: '15.15–16.30', title: 'Doa, Istirahat & Persiapan Sesi FTTI', category: 'ftti', detail: 'Ganti Jas Lengkap + Dasi Kotak! Cek Choir (20 Abad Ini & S.603), Kesaksian, FTT Corner, dan Kamera.', linkedHymns: ['s603', 'abad20'], status: 'todo', note: '' },
  { id: 'd2-9', day: '25', time: '16.30–18.00', title: 'SESI FTTI (Pelayanan Utama)', category: 'ftti', detail: 'Choir (20 Abad Ini & S.603 bait 1, 2, 4), Kesaksian (1 Sdra & 2 Sdri), Video Profil, & FTT Corner.', linkedHymns: ['s603', 'abad20'], status: 'todo', note: '' },
  { id: 'd2-10', day: '25', time: '18.00–19.00', title: 'Makan Malam & Tindak Lanjut FTT', category: 'kamar', detail: 'Dampingi pemuda yang terbeban setelah Sesi FTTI & arahkan mengisi Kartu Minat / Form.', status: 'todo', note: '' },
  { id: 'd2-11', day: '25', time: '19.00–20.00', title: 'Sesi 4: Ranting Pokok Anggur', category: 'sesi', detail: 'Kidung: S.2006 + K.655.', linkedBerita: 4, linkedHymns: ['s2006', 'k655'], status: 'todo', note: '' },
  { id: 'd2-12', day: '25', time: '20.00–20.30', title: 'Bagi Nikmat', category: 'grouping', detail: 'Ambil kesempatan berdiri, sharing, dan bersaksi tetap dalam roh.', status: 'todo', note: '' },
  { id: 'd2-13', day: '25', time: '20.30–21.00', title: 'Snack Time', category: 'general', detail: 'Perbauran hangat sebelum kembali ke kamar.', status: 'todo', note: '' },
  { id: 'd2-14', day: '25', time: '21.00–21.30', title: 'Istirahat & Persiapan Kamar', category: 'kamar', detail: 'Rapikan barang bawaan agar siap menjelang hari terakhir.', status: 'todo', note: '' },
  { id: 'd2-15', day: '25', time: '21.30–22.30', title: 'Penuntutan & Doa Malam Kamar (Malam 2)', category: 'kamar', detail: 'Sharing pengalaman pelatihan, sukacita yang didapat, dan doa penutup malam.', status: 'todo', note: '' },

  // Sabtu, 26 Des
  { id: 'd3-1', day: '26', time: '06.00–07.30', title: 'Penyegaran Pagi, Mandi & Packing Pulang', category: 'kamar', detail: 'Cek ulang kamar agar tidak ada barang tertinggal (jas, tumbler, charger, sepatu).', status: 'todo', note: '' },
  { id: 'd3-2', day: '26', time: '07.30–08.30', title: 'Makan Pagi', category: 'kamar', detail: 'Makan pagi bersama di lantai 2.', status: 'todo', note: '' },
  { id: 'd3-3', day: '26', time: '08.30–10.00', title: 'Special Fellowship', category: 'sesi', detail: 'Persekutuan khusus lintas lokalitas.', status: 'todo', note: '' },
  { id: 'd3-4', day: '26', time: '10.00–10.30', title: 'Break Time (Snack)', category: 'general', detail: 'Kesempatan terakhir kunjungan FTT Corner & berfoto/tukar kontak.', status: 'todo', note: '' },
  { id: 'd3-5', day: '26', time: '10.30–12.00', title: 'Sesi 5: Kesimpulan (Gerbang Yerusalem Baru)', category: 'sesi', detail: 'Kidung: S.507 (Kumpul di Yerusalem). Peneguhan visi SPPN 2026.', linkedBerita: 5, linkedHymns: ['s507'], status: 'todo', note: '' },
  { id: 'd3-6', day: '26', time: '12.00–13.30', title: 'Makan Siang Penutup', category: 'general', detail: 'Makan siang terakhir di Hall 1 Bandung.', status: 'todo', note: '' },
  { id: 'd3-7', day: '26', time: '13.30+', title: 'Kembali ke Lokal Masing-Masing', category: 'transport', detail: 'Cek bus kepulangan & seluruh inventaris FTT Corner. Sampai jumpa di SPPN 2027!', status: 'todo', note: '' }
];

const INITIAL_MINISTRY = {
  coordinator: {
    pic: 'Sdra. Michael Evan',
    tasks: [
      { id: 'c1', text: 'Sinkronisasi alur pelayanan FTTI dengan panitia SPPN Bandung', done: false },
      { id: 'c2', text: 'Pastikan distribusi tim Sport Hall 1–5 jelas untuk setiap anggota', done: false },
      { id: 'c3', text: 'Briefing final keberangkatan Kloter 1 (22 Des) & Kloter 2 (24 Des)', done: false }
    ]
  },
  musicChoir: {
    pics: 'Sdra. Alex & Sdra. Filipo',
    coordination: 'Sdra. Yosian & Gembala',
    songs: [
      { id: 'ms1', hymnId: 'abad20', title: '20 Abad Ini', detail: 'Kidung Wajib FTTI — Wajib Dihafal', status: 'proses' },
      { id: 'ms2', hymnId: 's603', title: 'Suplemen 603 (Bait 1, 2, dan 4)', detail: 'Nada E 4/4 — Wajib Dihafal', status: 'proses' }
    ],
    tasks: [
      { id: 'm1', text: 'Bersekutu & koordinasi aransemen/waktu dengan Sdra. Yosian & Gembala', done: false },
      { id: 'm2', text: 'Latihan gabungan & cek hafalan penuh seluruh peserta FTTI', done: false },
      { id: 'm3', text: 'Soundcheck & posisi panggung di Hall 1 Bandung', done: false }
    ]
  },
  gt: {
    leader: 'Sdra. Wahyu Simbolon',
    coordination: 'Sdri. Agnes',
    members: [
      { id: 'gt1', name: 'Anggota GT 1', ready: false },
      { id: 'gt2', name: 'Anggota GT 2', ready: false },
      { id: 'gt3', name: 'Anggota GT 3', ready: false },
      { id: 'gt4', name: 'Anggota GT 4', ready: false },
      { id: 'gt5', name: 'Anggota GT 5', ready: false },
      { id: 'gt6', name: 'Anggota GT 6', ready: false },
      { id: 'gt7', name: 'Anggota GT 7', ready: false }
    ]
  },
  fttCorner: [
    { id: 'fc1', item: 'Poster', status: 'draft', note: 'Desain & cetak siap pasang di booth' },
    { id: 'fc2', item: 'Booklet', status: 'draft', note: 'Cek jumlah eksemplar cukup untuk pemuda' },
    { id: 'fc3', item: 'Video Profil', status: 'draft', note: 'Test audio & format file di proyektor Hall 1' },
    { id: 'fc4', item: 'Kartu Minat', status: 'draft', note: 'Siapkan pulpen & kotak pengumpulan' },
    { id: 'fc5', item: 'Form', status: 'draft', note: 'Form fisik / QR digital siap dipindai' }
  ],
  cornerRoster: [
    { id: 'r1', slot: 'Kamis, 24 Des (16.00–18.00 • Daftar Ulang)', pic: '' },
    { id: 'r2', slot: 'Jumat, 25 Des (10.00–10.30 • Break Pagi)', pic: '' },
    { id: 'r3', slot: 'Jumat, 25 Des (12.00–13.30 • Makan Siang)', pic: '' },
    { id: 'r4', slot: 'Jumat, 25 Des (18.00–19.00 • Pasca Sesi FTTI)', pic: '' },
    { id: 'r5', slot: 'Sabtu, 26 Des (10.00–10.30 • Break Terakhir)', pic: '' }
  ],
  camera: {
    pics: 'Sdra. Calvin F & Sdra. Juan',
    tasks: [
      { id: 'cam1', text: 'Cek baterai cadangan, SD Card, tripod & mic', done: false },
      { id: 'cam2', text: 'Koordinasi izin dokumentasi (ingat aturan foto saat sesi berita)', done: false },
      { id: 'cam3', text: 'Dokumentasi khusus Sesi FTTI, FTT Corner, & perbauran', done: false }
    ]
  },
  testimonies: [
    { id: 't1', gender: 'Saudara (1)', name: '', topic: 'Pengalaman & sukacita selama pelatihan FTTI', status: 'draft' },
    { id: 't2', gender: 'Saudari (1)', name: '', topic: 'Kesaksian persembahan diri & panggilan Tuhan', status: 'draft' },
    { id: 't3', gender: 'Saudari (2)', name: '', topic: 'Kesaksian pertumbuhan hayat dalam pelatihan', status: 'draft' }
  ]
};

const INITIAL_PACKING = [
  { id: 'f1', cat: 'Khusus FTTI', name: 'Jas Lengkap (Seragam FTTI)', required: true, packed: false },
  { id: 'f2', cat: 'Khusus FTTI', name: 'Dasi Kotak (Seragam FTTI)', required: true, packed: false },
  { id: 'p1', cat: 'Pakaian', name: 'Kemeja atau kaos berkerah (warna bebas, sopan)', required: true, packed: false },
  { id: 'p2', cat: 'Pakaian', name: 'Celana panjang bahan/formal atau rok (bawah lutut)', required: true, packed: false },
  { id: 'p3', cat: 'Pakaian', name: 'Sepatu tertutup / sepatu sidang / flatshoes', required: true, packed: false },
  { id: 'p4', cat: 'Pakaian', name: 'Baju tidur sopan secukupnya', required: true, packed: false },
  { id: 'p5', cat: 'Pakaian', name: 'Kaos kaki (> 3 pasang / secukupnya)', required: true, packed: false },
  { id: 'p6', cat: 'Pakaian', name: 'Sandal', required: false, packed: false },
  { id: 'p7', cat: 'Pakaian', name: 'Tudung kepala (bagi saudari yang memerlukan)', required: false, packed: false },
  { id: 'b1', cat: 'Pribadi', name: 'Botol minum / tumbler (WAJIB)', required: true, packed: false },
  { id: 'b2', cat: 'Pribadi', name: 'Perlengkapan mandi (sikat gigi, pasta, shampo, sabun, handuk)', required: true, packed: false },
  { id: 'b3', cat: 'Pribadi', name: 'Obat-obatan pribadi yang diperlukan', required: true, packed: false },
  { id: 'b4', cat: 'Pribadi', name: 'Payung (opsional — antisipasi hujan Bandung)', required: false, packed: false },
  { id: 'b5', cat: 'Pribadi', name: 'Bekal makan siang perjalanan (Bus Kloter 2 — mandiri)', required: true, packed: false },
  { id: 's1', cat: 'Sidang', name: 'Alat tulis & buku catatan (untuk mencatat berita)', required: true, packed: false },
  { id: 's2', cat: 'Sidang', name: 'Alkitab fisik (opsional)', required: false, packed: false },
  { id: 's3', cat: 'Sidang', name: 'Kidung fisik (opsional)', required: false, packed: false }
];

const PROHIBITED_ITEMS = [
  { id: 'ban1', name: 'Benda Tajam / Berbahaya', desc: 'Pisau, gunting tajam, atau barang berpotensi membahayakan.' },
  { id: 'ban2', name: 'Rokok & Vape', desc: 'Dilarang keras dibawa maupun digunakan di seluruh area Balai Sidang.' },
  { id: 'ban3', name: 'Minuman Beralkohol / Keras', desc: 'Segala bentuk minuman memabukkan.' },
  { id: 'ban4', name: 'Benda Praktik Mistik', desc: 'Segala benda yang berkaitan dengan praktik mistik.' },
  { id: 'ban5', name: 'Uang Tunai Berlebihan', desc: 'Bawa uang secukupnya; kehilangan bukan tanggung jawab panitia.' },
  { id: 'ban6', name: 'Perhiasan / Aksesori Berlebihan', desc: 'Jaga kesederhanaan dan keamanan barang pribadi.' }
];

const BERITA_DATA = [
  {
    id: 1,
    title: 'Berita 1: Saksi-Saksi',
    kidung: 'NS 955 + S.15',
    linkedHymns: ['ns955', 's15'],
    verses: 'Kis. 1:8; 5:32; 22:15, 20; Flp. 1:27',
    keyVerseText: 'Kisah Para Rasul 1:8 — "Tetapi kamu akan menerima kuasa, kalau Roh Kudus turun ke atas kamu, dan kamu akan menjadi saksi-Ku di Yerusalem dan di seluruh Yudea dan Samaria dan sampai ke ujung bumi."',
    fokus: 'Tuhan telah menugaskan kita untuk menjadi saksi; melalui kehidupan kita sehari-hari, kita hendaknya menjadi pribadi-pribadi yang bersaksi dan yang membawa kesaksian tentang Kristus yang telah bangkit dan naik ke surga kepada semua orang di sekitar kita.',
    outline: [
      {
        roman: 'I',
        title: 'Dalam Kis. 1:8 Tuhan Yesus tidak berkata "Engkau harus mengabarkan injil," tetapi "Engkau harus menjadi saksi-saksi-Ku":',
        points: [
          'A. Pemberitaan Injil merujuk pada suatu kegiatan, sedangkan bersaksi berarti menghadirkan kesaksian hidup tentang Dia (Allah yang menjadi manusia, disalibkan, dibangkitkan, diperhidupkan melalui kaum beriman — Flp. 1:20-21a; Kis. 5:32; 22:15, 20).',
          'B. Setiap kaum beriman haruslah seorang saksi Tuhan; selama kita memiliki hayat Tuhan, kita adalah saksi-saksi yang melihat dan kemudian mempersaksikan (Titus 3:4-6; Gal. 1:15-16).',
          'C. Kita tidak hanya memerlukan perkataan, tetapi kehidupan yang bercahaya/bersinar di hadapan manusia (1 Tes. 1:5, 9; Flp. 1:27; 2 Tim. 4:12). Faktor paling meyakinkan adalah kehidupan sehari-hari kita.'
        ]
      },
      {
        roman: 'II',
        title: 'Kis. 1:8 memberitahu bahwa kesaksian kita haruslah "di Yerusalem, seluruh Yudea, Samaria, sampai ke ujung bumi":',
        points: [
          'A. Mulai dari Yerusalem sampai ke ujung bumi, bukan sebaliknya.',
          'B. Banyak yang rela pergi jauh, tetapi enggan menjangkau tempat terdekat (Kis. 10:34; 1 Tim. 2:1, 3-4).',
          'C. "Yerusalem" hari ini adalah kerabat, teman-teman, dan tetangga kita — berdoa bagi mereka, membawa mereka ke hadapan Tuhan, dan setia bersaksi.',
          'D. Ini perintah sekaligus janji Tuhan: ketika kita pergi keluar, Roh Ekonomikal Tuhan menaungi kita (Kis. 1:8; 4:33; Ef. 6:20).'
        ]
      }
    ]
  },
  {
    id: 2,
    title: 'Berita 2: Pemberita Injil dan Kebenaran',
    kidung: 'K.665',
    linkedHymns: ['k665'],
    verses: 'Kis. 21:8; Ef. 4:11-12; 2 Tim. 4:5; Kis. 5:42; 2:46-47',
    keyVerseText: '2 Timotius 4:5 — "Tetapi kuasailah dirimu dalam segala hal, sabarlah menderita, lakukanlah pekerjaan pemberita Injil dan tunaikanlah tugas pelayananmu!"',
    fokus: 'Setiap kaum beriman dapat melakukan pekerjaan pemberitaan Injil dan mendapatkan orang bagi pembangunan Tubuh; dengan berlatih berdoa, dipenuhi Roh, mencurahkan Firman, dan membuka rumah untuk membawa orang berdosa kepada Tuhan setiap tahunnya sebagai pewarta resmi ekonomi Perjanjian Baru Allah.',
    outline: [
      { roman: 'I', title: 'Allah Sang Penyelamat kita mendambakan semua orang diselamatkan (1 Tim. 2:4; Yoh. 3:16-17).', points: [] },
      {
        roman: 'II',
        title: 'Pekerjaan seorang pemberita Injil adalah mendapat orang bagi pembangunan Tubuh Kristus:',
        points: [
          'A. Untuk pembangunan Tubuh kita perlu bahan: pergi kepada kaum berdosa, menolong mereka percaya, menjadi anggota Tubuh (Hag. 1:8; Ef. 4:12).',
          'B. Walau tidak berkarunia khusus seperti Filipus (Kis. 21:8), seperti Timotius kita tetap diperintahkan melakukan pekerjaan pemberita Injil (2 Tim. 4:5).'
        ]
      },
      {
        roman: 'III',
        title: '"Melakukan pekerjaan seorang pemberita Injil" (2 Tim. 4:5):',
        points: [
          'A. Luangkan waktu berlatih memberitakan Injil (Kis. 8:5, 25, 35).',
          'B. Berbicara kepada tetangga, kerabat, teman sekelas, dan teman-teman (2 Tim. 4:2).',
          'C. Baik kesempatan sudah matang maupun belum, tetap dorong mereka untuk percaya.',
          'D. 4 Kunci efektif: Doa, Roh, Firman, dan Rumah-rumah (Kis. 1:14; 2:4, 42, 46-47).'
        ]
      },
      {
        roman: 'IV',
        title: 'Tempat terbaik untuk memberitakan Injil adalah di dalam rumah-rumah (Kis. 5:42; 2:46-47):',
        points: [
          'A. Mulut memberitakan Injil, kehidupan sehari-hari menguatkannya (Flp. 1:27).',
          'B. Suasana rumah santai, hangat, tidak formal — leluasa bersaksi dan berdiskusi (teladan sidang rumahan mula-mula & George Müller).',
          'C. Buka rumah kita dengan atmosfer hangat agar sering membawa orang kepada Tuhan.'
        ]
      },
      {
        roman: 'V',
        title: 'Pemberita adalah penyiar Injil Kristus, pewarta resmi ekonomi Perjanjian Baru Allah:',
        points: [
          'A. Inti pemberita adalah representasi: Allah berbicara, kita mewakili-Nya dengan berbicara.',
          'B. Nuh di PL adalah "pemberita kebenaran" melawan generasi jahat (2 Ptr. 2:5) — mendengar dan memahami firman terlebih dulu.',
          'C. Paulus di PB ditetapkan sebagai pemberita (1 Tim. 2:7): berbicara berani (Ef. 6:19) dengan kesetiaan terhadap firman, bukan sekadar kefasihan.'
        ]
      }
    ]
  },
  {
    id: 3,
    title: 'Berita 3: Imam-Imam yang Berjerih Lelah',
    kidung: 'K.657',
    linkedHymns: ['k657'],
    verses: 'Rm. 15:16; 1 Ptr. 2:5, 9; Why. 1:5b-6a; 5:9b-10',
    keyVerseText: 'Roma 15:16 — "...bahwa aku boleh menjadi pelayan Kristus Yesus bagi bangsa-bangsa bukan Yahudi dalam pelayanan pemberitaan Injil Allah, supaya bangsa-bangsa bukan Yahudi dapat diterima oleh Allah sebagai persembahan yang berkenan kepada-Nya, yang disucikan oleh Roh Kudus."',
    fokus: 'Cara menjadi imam yang berjerih lelah hari ini adalah dengan datang kepada Tuhan dan mengontaki Dia dengan membuka diri kepada-Nya. Kita bangkit menjalankan fungsi imamat Perjanjian Baru secara korporat untuk memuaskan hati Allah dan memberitakan kebajikan Kristus.',
    outline: [
      {
        roman: 'I',
        title: 'Paulus sebagai teladan "imam yang berjerih lelah dalam pemberitaan Injil Allah" (Rm. 15:16):',
        points: [
          'A. Teladan Paulus patut diikuti semua orang percaya (1 Tim. 1:16).',
          'B. Makna Yunani: "imam" + "memberikan tenaga" (berjerih lelah).',
          'C. Membawa orang berdosa ke dalam Kristus sebagai pertambahan Kristus dan terus memberi makan hingga menyerahkan diri sebagai persembahan hidup (Rm. 12:1).',
          'D. Kuncinya: datang kepada Tuhan, terbuka dalam doa (1 Ptr. 2:4; Ef. 1:16; Kol. 4:12) sehingga hidup dan agresif dalam roh melayani orang lain.',
          'E. Semua kaum beriman — bahkan yang paling muda — adalah imam PB (Why. 1:5b-6a). Mempersembahkan kurban rohani (Kristus & jiwa-jiwa yang diselamatkan) adalah tugas keseharian kita (1 Ptr. 2:5; Kol. 1:28-29).'
        ]
      },
      {
        roman: 'II',
        title: '1 Petrus 2:9 — "Imamat yang rajani... memberitakan perbuatan-perbuatan besar dari Dia":',
        points: [
          'A. Imamat adalah kelompok imam yang dibangun bersama secara korporat.',
          'B. Memberitakan kebajikan-Nya untuk membawa Allah kepada orang lain (Yes. 12:2-6).',
          'C. Nyatakan kasih, belas kasihan, dan pengampunan Allah lewat kehidupan kita sehari-hari (2 Ptr. 1:3; Flp. 4:8-9).'
        ]
      }
    ]
  },
  {
    id: 4,
    title: 'Berita 4: Ranting Pokok Anggur',
    kidung: 'S.2006 + K.655',
    linkedHymns: ['s2006', 'k655'],
    verses: 'Yohanes 15:1-11',
    keyVerseText: 'Yohanes 15:5 — "Akulah pokok anggur dan kamulah ranting-rantingnya. Barangsiapa tinggal di dalam Aku dan Aku di dalam dia, ia berbuah banyak, sebab di luar Aku kamu tidak dapat berbuat apa-apa."',
    fokus: 'Sebagai ranting-ranting yang tinggal di dalam Kristus — sang pokok anggur — kita menikmati persekutuan ilahi serta senantiasa terpelihara dalam keadaan baru, segar, dan lembut, agar dapat menghasilkan buah yang tetap demi kemuliaan-Nya.',
    outline: [
      {
        roman: 'I',
        title: 'Kaum beriman di dalam Kristus adalah ranting-ranting yang berbuah yang tinggal dalam pokok anggur:',
        points: [
          'A. Pokok anggur (Kristus) + ranting (kaum beriman) adalah organisme Allah Tritunggal untuk mengekspresikan hayat ilahi (Yoh. 15:1-5).',
          'B. Terpisah dari Kristus kita tidak dapat berbuat apa-apa; kita harus tinggal/berdiam di dalam Dia (ay. 4-5).',
          'C. Tinggal dalam Kristus berarti tinggal dalam kasih-Nya, mengasihi Dia & sesama (Yoh. 15:9-10, 16-17).',
          'D. Menjaga persekutuan terus-menerus setiap hari dan setiap jam tanpa penghalang (1 Yoh. 1:3; 2 Kor. 13:14).',
          'E. Biarkan firman-Nya tinggal dalam kita sebagai roh dan hayat (Yoh. 15:7; 6:63).'
        ]
      },
      {
        roman: 'II',
        title: 'Menghasilkan buah adalah kehidupan yang wajar bagi ranting yang melekat pada pokok anggur:',
        points: [
          'A. Pokok anggur khusus untuk penyebaran & pelipatgandaan hayat — hanya berguna untuk berbuah.',
          'B. Tuhan adalah hayat untuk menghasilkan hayat (Yoh. 12:24).',
          'C. Buah di Yoh. 15 mengacu pada kaum beriman baru ("pergi dan menghasilkan buah", ay. 16), berbeda dengan buah Roh di Gal. 5:22.',
          'D. Ranting berbuah perlu dipangkas (bagian tua dipotong) agar tetap baru, segar, dan muda (ay. 2).',
          'E. Tidak berbuah mengakibatkan hilangnya sukacita dan persekutuan kaya (ay. 6).',
          'F. Semua ranting saling berkaitan: kita berbuah di dalam satu Tubuh dengan satu hayat.'
        ]
      }
    ]
  },
  {
    id: 5,
    title: 'Berita 5: Gerbang Yerusalem Baru',
    kidung: 'S.507',
    linkedHymns: ['s507'],
    verses: 'Why. 21:12-13, 18, 21, 25; 22:14',
    keyVerseText: 'Wahyu 21:21 & 25 — "Dan kedua belas pintu gerbang itu adalah dua belas mutiara... dan pintu-pintu gerbangnya tidak akan ditutup pada siang hari, sebab malam tidak akan ada lagi di sana."',
    fokus: 'Dalam kehidupan Kristen dan kehidupan gereja kita, meskipun kita harus memiliki tembok pemisah berupa kekudusan serta penampakan Allah dalam kemuliaan-Nya, kita juga harus menjadi gerbang mutiara — sebagai jalan masuk bagi orang lain untuk menjalin hubungan dengan kita dan masuk ke dalam.',
    outline: [
      { roman: 'I', title: 'Yerusalem Baru adalah susunan hidup semua kaum saleh sepanjang generasi — mempelai Kristus & kota kudus Allah (Why. 21:9-10, 3).', points: [] },
      {
        roman: 'II',
        title: 'Kota itu memiliki 12 gerbang untuk komunikasi, jalan masuk dan keluar (ay. 12):',
        points: [
          'A. Selain membangun dinding pemisah, kita perlu bukaan/gerbang agar orang dapat masuk.',
          'B. Gerbang terbuat dari mutiara — hasil sekresi ganda: kematian Kristus yang menebus & kebangkitan-Nya yang menyalurkan sari hayat. Tetap dekat pada luka-luka-Nya mengubah kita menjadi mutiara sehingga menjadi gerbang bagi orang lain.',
          'C. Menyandang nama 12 suku Israel (melambangkan hukum) agar segala interaksi dalam kota kudus tertib sesuai hukum.'
        ]
      },
      {
        roman: 'III',
        title: 'Tiga gerbang di masing-masing dari keempat sisinya (ay. 13):',
        points: [
          'A. Menghadap 4 arah mata angin: terbuka bagi semua bangsa dari arah mana pun (Mat. 28:19; Why. 22:14).',
          'B. Tembok kehidupan Kristen/gereja harus menyediakan jalan masuk yang memadai dari segala arah.',
          'C. 3 gerbang di setiap sisi melambangkan Allah Tritunggal (Bapa, Putra, Roh Kudus) bekerja bersama mencari dan membawa orang berdosa (3 perumpamaan Lukas 15). Penggembalaan kita harus selaras dengan kasih Allah (Yoh. 21:15-17).',
          'D. Tembok memisahkan dari bangsa-bangsa, namun gerbang terus terbuka bagi mereka (Why. 21:25).'
        ]
      }
    ]
  }
];

// PPT Kidung terstruktur per-slide agar siap tayang proyektor & latihan hafalan
const INITIAL_HYMNS_PPT = [
  {
    id: 's603',
    code: 'S. 603',
    title: 'Membangun Hendaklah Sekarang',
    keySig: 'E 4/4',
    category: 'Wajib FTTI',
    note: 'Wajib Dihafal FTTI: Bait 1, 2, dan 4',
    slides: [
      {
        label: 'Bait 1',
        highlight: true,
        text: `Da-ud angkat sumpah, tak akan masuk kemah,
Tak baring di ranjang, mata pun takkan pejam,
Sam-pai Tuhan mendapatkan tempat per-hen-ti-an,
Yang Ku-a-sa menantikan tempat bersemayam.`
      },
      {
        label: 'Bait 2',
        highlight: true,
        text: `Kita sungguh buta, mengurus awak saja,
Ba-it Allah kersang; o, utamakan Tuhan!
Na-ik gunung, cari bahan, bangun Ba-it Allah,
Jangan bilang, “Besok saja”, hendaklah sekarang!`
      },
      {
        label: 'Bait 3 (Referensi)',
        highlight: false,
        text: `Hentaklah antero, biar serempak membangun,
S’perti hari Da-ud menjawab panggilan-Nya.
Sehati, jalin tersusun, amanat teragung,
Gemar kita, perkenan-Nya, ya, kita membangun!`
      },
      {
        label: 'Bait 4',
        highlight: true,
        text: `Bagi g’reja Tuhan, lupakan yang la-in-nya,
Sembahkan segala, ’tuk rumah-Nya semata!
T’radap gereja terbina, alam maut tak daya.
Bangun kita, tanpa lambat, balik-Nya biar cepat!`
      }
    ]
  },
  {
    id: 'abad20',
    code: 'FTTI #1',
    title: '20 Abad Ini',
    keySig: 'Choir FTTI',
    category: 'Wajib FTTI',
    note: 'Kidung Wajib Dihafal FTTI — Klik "Edit Slide" untuk menempel lirik lengkapnya.',
    slides: [
      {
        label: 'Bait 1 (Siap Diisi)',
        highlight: true,
        text: `Klik tombol "Edit Slide" di kanan atas untuk menempel lirik "20 Abad Ini".
Pisahkan antar bait dengan satu baris kosong agar otomatis menjadi slide PPT terpisah!`
      }
    ]
  },
  {
    id: 'banner',
    code: 'BANNER',
    title: 'Saksi-Saksi Kristus yang Setia',
    keySig: 'Tune: K.241',
    category: 'Banner Song',
    note: 'Tema SPPN 2026 — Merangkum 5 Berita',
    slides: [
      {
        label: 'Bait 1 • Berita 1 (Saksi-Saksi)',
        highlight: false,
        text: `Tuhan menugaskan kami jadi saksi,
saksi Kristus bangkit, na-ik.
Bukan hanya kata, namun bercahaya;
pancar Kristus pada orang.`
      },
      {
        label: 'Koor',
        highlight: true,
        text: `O Tuhan, kami saksi-Mu,
ber-bu-ah bagi Tubuh-Mu.
Imamat kudus-rajani yang j'rih lelah;
Gerbang Yerusalem Baru.`
      },
      {
        label: 'Bait 2 • Berita 2 (Pemberita Injil)',
        highlight: false,
        text: `Siar Injil, dapatkan orang bagi Tubuh,
d'ngan do-a, penuh Roh itu,
Salur firman, buka rumah, bawa jiwa;
Pewarta ekonomi-Nya.`
      },
      {
        label: 'Bait 3 • Berita 3 (Imam Berjerih Lelah)',
        highlight: false,
        text: `Imam ber-j'rih lelah datang pada Tuhan,
terbuka mengontak-i Dia;
Hingga bangkit jalankan fungsi imamat,
siar bajik-Nya, suplai orang.`
      },
      {
        label: 'Bait 4 • Berita 4 (Ranting Pokok Anggur)',
        highlight: false,
        text: `Ranting tinggal dalam Kristus - Pokok Anggur,
nikmati s'kutu d'ngan Tuhan;
Hingga senantia-sa, baru, segar, lembut,
ber-buah 'tuk kemu-lia-an-Nya.`
      },
      {
        label: 'Bait 5 • Berita 5 (Gerbang Yerusalem Baru)',
        highlight: false,
        text: `Hidup g'reja miliki tembok pemisah,
dan kita gerbang mu-tia-ra;
Jalan masuk terbuka bagi s'mua orang,
terjalin persekutu-an.`
      }
    ]
  },
  {
    id: 'ns955',
    code: 'NS 955',
    title: 'But You Shall Receive Power',
    keySig: 'Sesi 1',
    category: 'Berita 1',
    note: 'Berita 1: Saksi-Saksi',
    slides: [
      {
        label: 'Verse',
        highlight: false,
        text: `But you shall receive power
When the Holy Spirit comes upon you,
And you shall be My witnesses
Unto the uttermost part of the earth.`
      },
      {
        label: 'Chorus',
        highlight: true,
        text: `The blessing of the Spirit,
To build the church and fill the earth
With the blessing of the Triune God,
Is poured out on the one accord.`
      }
    ]
  },
  {
    id: 's15',
    code: 'S. 15',
    title: 'Ku Mau Memuji Allah Tak Henti',
    keySig: 'Sesi 1',
    category: 'Berita 1',
    note: 'Berita 1: Saksi-Saksi',
    slides: [
      {
        label: 'Bait 1',
        highlight: false,
        text: `Ku memuji Allah tak henti, Dia hidup dalamku,
Dia-lah segalaku, suplai hayat s'lalu.
Ku memuji Allah tak henti, Dia hidup dalamku,
selama tak pisah.`
      },
      {
        label: 'Koor',
        highlight: true,
        text: `Kini dalam roh ku nikmat Kristus jadi s'galaku.
Seru nama-Nya, Dia-lah rea-li-tas-ku.
Buka mulut, ku 'kan kecap, Tuhan betapa limpah.
Dialah suplai hayat a-jaib pun limpah.`
      },
      {
        label: 'Bait 2',
        highlight: false,
        text: `Oleh pohon hayat ku hidup, bu-ah-nya rawatku,
Hayatnya kuat-kanku, ku hidup selalu.
Oleh pohon hayat ku hidup, tiap hari ku nikmat,
Dia makanan hayat.`
      },
      {
        label: 'Bait 3',
        highlight: false,
        text: `Aliran hayat di dalamku, mengalir tak putus,
Pancar, 'ngalir terus, ku teresap jenuh.
Aliran hayat di dalamku, Dia aliran hayat,
'Ngalir hingga kekal.`
      }
    ]
  },
  {
    id: 'k665',
    code: 'K. 665',
    title: 'Memberitakan Injil — Suplaikan Kristus',
    keySig: 'Sesi 2',
    category: 'Berita 2',
    note: 'Berita 2: Pemberita Injil dan Kebenaran',
    slides: [
      {
        label: 'Bait 1',
        highlight: false,
        text: `Ke du-ni-a su-plai Kris-tus,
tak ha-nya de-ngan ka-ta,
Le-wat hi-dup sa-lur Kris-tus,
ke o-rang yang ka-sih-an.`
      },
      {
        label: 'Koor',
        highlight: true,
        text: `Ke du-ni-a, su-plai Kris-tus,
Dia tam-pil di hi-dup-mu.
Hi-dup san-dar, sa-lur Kris-tus,
o-rang da-pat-kan Kris-tus.`
      },
      {
        label: 'Bait 2',
        highlight: false,
        text: `Ke du-ni-a suplai Kristus - Tuhan yang kau miliki;
Salurkan pada famili, jadi sukses, limpahnya.`
      },
      {
        label: 'Bait 3',
        highlight: false,
        text: `Ke du-ni-a suplai Kristus - Kristus yang kau nikmati;
Salurkan kepada teman, jadi megah, berkatnya.`
      },
      {
        label: 'Bait 4',
        highlight: false,
        text: `Ke du-ni-a suplai Kristus, Dia hayat dan s'galamu,
Salurkan pada s'mua orang, orang nikmat limpah-Nya.`
      }
    ]
  },
  {
    id: 'k657',
    code: 'K. 657',
    title: 'Pelayanan — Menikmati Kristus sebagai Segala',
    keySig: 'Sesi 3',
    category: 'Berita 3',
    note: 'Berita 3: Imam-Imam yang Berjerih Lelah',
    slides: [
      {
        label: 'Bait 1',
        highlight: false,
        text: `Hi-dup i-man sungguh ber-kat,
Kris-tus ja-di s'ga-la-nya!
Kristus, sandang, pa-ngan, pa-pan,
pun wa-ris-an me-re-ka.`
      },
      {
        label: 'Koor',
        highlight: true,
        text: `Hi-dup i-man sungguh ber-kat!
Kris-tus ja-di s'ga-la-nya!
Kristus, sandang, pangan, papan,
pun wa-ris-an me-re-ka.`
      },
      {
        label: 'Bait 2',
        highlight: false,
        text: `Pa-kaian pelayanannya, s'mua keindahan Kristus;
Tutup bahu, tutup dada, s'marak, hormat, dan mu-lia.`
      },
      {
        label: 'Bait 3',
        highlight: false,
        text: `Imam persembahkan Kristus, kurban perkenan Allah,
'Nikmati Dia s'bagai pangan, penuh d'ngan kaya Kristus.`
      },
      {
        label: 'Bait 4',
        highlight: false,
        text: `Pakai Kristus esa d'ngan-Nya, lahir ada wujud-Nya;
Makan Kristus baur dengan-Nya, batin dipenuhi-Nya.`
      },
      {
        label: 'Bait 5',
        highlight: false,
        text: `Ke-diam-an imam ilahi, Kristus yang di-per-lu-as;
Di sini imam terbangun, jadi rumah rohani.`
      },
      {
        label: 'Bait 6',
        highlight: false,
        text: `Kristus segalanya imam, warisan unik imam,
Hidup dan perihal imam, se-mua-nya ia-lah Kristus.`
      }
    ]
  },
  {
    id: 's2006',
    code: 'S. 2006',
    title: 'Tinggal Dalam Pokok Anggur',
    keySig: 'Sesi 4',
    category: 'Berita 4',
    note: 'Berita 4: Ranting Pokok Anggur',
    slides: [
      {
        label: 'Bait 1',
        highlight: false,
        text: `Kita nampak kiat hidup, Nampak visi ilahi,
Kita tinggal dalam Kristus,
kita tinggal dalam pokok anggur.`
      },
      {
        label: 'Koor',
        highlight: true,
        text: `Dalam pokok anggur, dalam pokok anggur
Limpah hayat Allah buatku!
Kini, ku di sini, tidak pergi lagi,
ku tinggal dalam pokok anggur.`
      },
      {
        label: 'Bait 2',
        highlight: false,
        text: `Tak perlu lagi bergumul, Mencari jalan masuk,
Kini kita t'lah di dalam,
Haleluya, dalam pokok anggur.`
      },
      {
        label: 'Bait 3',
        highlight: false,
        text: `Urapan kerja di batin, Urapan yang ilahi,
Urapkan hakiki Allah,
Sa-at tinggal dalam pokok anggur.`
      },
      {
        label: 'Bait 4',
        highlight: false,
        text: `Hidup dalam arus hayat, Terang pancar di dalam,
Allah dan insan, serumah,
Saling tinggal dalam pokok anggur.`
      }
    ]
  },
  {
    id: 'k655',
    code: 'K. 655',
    title: 'Pelayanan — Pengaliran Hayat',
    keySig: 'Sesi 4',
    category: 'Berita 4',
    note: 'Berita 4: Ranting Pokok Anggur',
    slides: [
      {
        label: 'Bait 1',
        highlight: false,
        text: `A-lir ha-yat i-tu kar-ya, i-tu pun ke-hi-du-pan;
Hi-dup, kar-ya ja-di sa-tu, ba-ru a-da ha-sil-nya.
Peng-a-lam-an ja-di b'ri-ta, b'ri-ta ha-sil p'nga-lam-an,
E-sa peng-a-lam-an, b'ri-ta; b'ri-ta ba-ru-lah ku-at.`
      },
      {
        label: 'Bait 2',
        highlight: false,
        text: `Karya itu bu-ah hayat, hasil dari Roh itu;
S'perti ranting anggur ber-buah, 'nyatakan hayat limpah.
Kristus yang kerja lewatku, ekspresikan hayat-Nya,
Hingga kaya limpah hayat, tertampak depan orang.`
      },
      {
        label: 'Bait 3',
        highlight: false,
        text: `Bukan gerakan ma-nu-sia, tapi Roh Kudus Tuhan;
Bukan tindakan lu-ar-an, tapi tindakan batin.
Bukan semacam usaha, tapi hidupkan hayat;
Bukan jerih untuk sukses, tapi Kristus tertampil.`
      },
      {
        label: 'Bait 4',
        highlight: false,
        text: `Rencana dan usahaku harus dikesampingkan;
Biar Dia bekerja lewatku, merampungkan hasrat-Nya.
Hakikiku dan milik-ku, dimatikan se-mu-a;
Tuhan hidup me-la-lui-ku, nyata limpah, elok-Nya.`
      }
    ]
  },
  {
    id: 's507',
    code: 'S. 507',
    title: 'Kumpul di Yerusalem',
    keySig: 'Sesi 5',
    category: 'Berita 5',
    note: 'Berita 5: Gerbang Yerusalem Baru',
    slides: [
      {
        label: 'Bait 1',
        highlight: false,
        text: `Kumpul di Yerusalem, lepas Babilo-ni-a.
Saksikan ke-e-sa-an. O, mu-li-a bagi-Nya!
Tolak s'mua teo-ri hampa, lepas s'mua doktrin sia-sia.
Jaga ke-e-sa-an roh, dalam gereja lokal.`
      },
      {
        label: 'Koor',
        highlight: true,
        text: `Haleluya! Haleluya!
Satu hatilah kita membangun Tubuh Kristus.
Haleluya! Haleluya!
Di gereja lokal kita s'mua hidup.`
      },
      {
        label: 'Bait 2',
        highlight: false,
        text: `Agar pe-mu-li'an lancar, imam kita perlukan,
Tinggal di dalam Tuhan, o, mu-li-a bagi-Nya!
Imam hidup depan-Nya, Kristus meresapinya,
Bangun istana Allah, di se-mua g'reja lokal.`
      },
      {
        label: 'Bait 3',
        highlight: false,
        text: `Mata kita tercelik, nampak pengaturan-Nya,
Allah mutlak ber-kua-sa, o, mu-li-a bagi-Nya!
Agar g'reja terbangun, peganglah syarat ini:
Pada roh ta-at mutlak, di se-mua g'reja lokal.`
      },
      {
        label: 'Bait 4',
        highlight: false,
        text: `Mezbah kita hampiri, s'mua tersembah bagi-Nya,
De-mi-ki-an mengabdi, o, mu-li-a bagi-Nya!
Rela s'rahkan bagi-Nya, tanpa berbantah-bantah,
Nyata Tubuh yang esa di se-mua g'reja lokal.`
      },
      {
        label: 'Bait 5',
        highlight: false,
        text: `Pondasi t'lah terdiri, mu-lia megah ternyata,
Kita bergirang hati, o, mu-li-a bagi-Nya!
Mari kita bersorak, biar bangsa-bangsa dengar,
Musuh-musuh terhempas, di se-mua g'reja lokal.`
      }
    ]
  }
];

const TATA_TERTIB_SECTIONS = [
  {
    id: 'A',
    title: 'A. Peraturan Umum',
    items: [
      'Peserta WAJIB memakai name tag selama berada di area Balai Sidang.',
      'Senantiasa melatih roh bukan hanya saat sesi berita, tetapi juga saat makan dan di kamar.',
      'Wajib saling berbaur dengan peserta lain (khususnya yang tidak se-hall / se-lokalitas).',
      'Wajib mengikuti setiap jadwal secara ketat, kecuali sakit dengan izin panitia SPPN 2026.',
      'Peserta saudara dilarang masuk wilayah saudari, begitu juga sebaliknya.',
      'DILARANG MEROKOK di seluruh area Balai Sidang dan sekitarnya.',
      'Dilarang membuang sampah sembarangan di seluruh area Balai Sidang.',
      'Barang berharga pribadi menjadi tanggung jawab masing-masing peserta.',
      'Dilarang meninggalkan Balai Sidang tanpa sepengetahuan yang melayani.',
      'Peserta membawa obat-obatan pribadi.'
    ]
  },
  {
    id: 'B',
    title: 'B. Di Dalam Balai Sidang (Saat Berita)',
    items: [
      'Wajib hadir 5 menit sebelum sesi dimulai.',
      'Semua handphone harap di-silent saat sesi berlangsung.',
      'Diharapkan tidak ke toilet saat sesi dimulai; gunakan waktu break.',
      'Tidak diperkenankan makan atau minum selama sesi berlangsung.',
      'Tidak diperkenankan mengambil gambar (foto) saat sesi.',
      'Diharapkan aktif mencatat agar fokus, tidak mengantuk, dan menikmati beban berita.',
      'Setelah sesi berita, ambil kesempatan sharing dan bersaksi tetap di dalam roh.'
    ]
  },
  {
    id: 'C',
    title: 'C. Di Ruang Makan',
    items: [
      'Belajar mengucapkan "terima kasih" kepada yang melayani.',
      'Mengucap syukur dan WAJIB menghabiskan makanan yang sudah diambil.',
      'Aktif bersekutu & membagikan kenikmatan firman dengan peserta lain.',
      'Menjaga kebersihan ruang makan.',
      'Lokasi makan hanya di lantai dua (ruang makan), tidak di tempat lain.'
    ]
  },
  {
    id: 'D',
    title: 'D. Di Dalam Kamar',
    items: [
      'Jaga ketenangan kamar khususnya pada jam istirahat.',
      'Jaga kerapian & kebersihan kamar setiap meninggalkan kamar (ranjang, sprei, selimut, tas).',
      'Matikan lampu dan kipas angin/AC setiap meninggalkan kamar.',
      'Ketua kamar WAJIB menitipkan kunci kamar ke meja Tata Harian setiap meninggalkan kamar.',
      'Tidak diperkenankan makan makanan berat maupun ringan di dalam kamar.'
    ]
  },
  {
    id: 'E',
    title: 'E. Penggunaan Toilet / Kamar Mandi',
    items: [
      'Buang tissue di tempat sampah — DILARANG membuang tissue atau barang apa pun ke kloset.',
      'Hemat penggunaan air, sabun, dan tissue.',
      'Membawa perlengkapan mandi sendiri.',
      'Berlatih untuk mandi dalam waktu cepat.'
    ]
  }
];

const PPT_THEMES = {
  navy: {
    name: 'Royal Navy',
    bg: 'bg-gradient-to-br from-[#0B172A] via-[#13294B] to-[#1E3A5F]',
    text: 'text-white',
    sub: 'text-amber-300',
    badge: 'bg-amber-400/20 text-amber-200 border border-amber-300/30'
  },
  stage: {
    name: 'Stage Black',
    bg: 'bg-black',
    text: 'text-white',
    sub: 'text-yellow-300',
    badge: 'bg-yellow-400/20 text-yellow-200 border border-yellow-400/30'
  },
  cream: {
    name: 'Warm Paper',
    bg: 'bg-gradient-to-br from-[#FAF6EE] to-[#F0E6D2]',
    text: 'text-slate-900',
    sub: 'text-amber-800',
    badge: 'bg-amber-700/15 text-amber-900 border border-amber-700/20'
  },
  emerald: {
    name: 'Forest Deep',
    bg: 'bg-gradient-to-br from-[#06281E] via-[#0B3D2E] to-[#13543F]',
    text: 'text-emerald-50',
    sub: 'text-amber-200',
    badge: 'bg-emerald-300/20 text-emerald-100 border border-emerald-300/30'
  }
};

const DEFAULT_STATE_V2 = {
  darkMode: false,
  profile: {
    name: 'Pelayan FTTI / Peserta SPPN',
    kloter: 'kloter1',
    sportHallTeam: 'Tim 1',
    roomNumber: '',
    busNumber: ''
  },
  prayerDays: [
    { day: 1, label: 'Hari 1 (22 Des)', ledBySpirit: false, noFoothold: false },
    { day: 2, label: 'Hari 2 (23 Des)', ledBySpirit: false, noFoothold: false },
    { day: 3, label: 'Hari 3 (24 Des)', ledBySpirit: false, noFoothold: false },
    { day: 4, label: 'Hari 4 (25 Des)', ledBySpirit: false, noFoothold: false },
    { day: 5, label: 'Hari 5 (26 Des)', ledBySpirit: false, noFoothold: false }
  ],
  customPrayers: [],
  schedule: INITIAL_SCHEDULE,
  ministry: INITIAL_MINISTRY,
  packing: INITIAL_PACKING,
  prohibitedVerified: false,
  beritaNotes: { 1: '', 2: '', 3: '', 4: '', 5: '' },
  beritaChecked: {}, // { '1-I': true }
  roomCare: {
    day24: { doaMalam: false, pendampinganMakan: false, penuntutan: false },
    day25: { doaMalam: false, pendampinganMakan: false, penuntutan: false },
    shepherdingLogs: []
  },
  hymnsPpt: INITIAL_HYMNS_PPT
};

// ============================================================================
// 2. UTILITAS (Audio Chime, Format Timer, Ekspor Offline PPT HTML, Laporan WA)
// ============================================================================

function playChimeSound(enabled) {
  if (!enabled) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.15, now + idx * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.65);
    });
  } catch {
    // Abaikan jika browser memblokir autoplay audio
  }
}

function formatTimer(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getCountdownInfo(targetDateStr) {
  const now = new Date();
  const target = new Date(targetDateStr);
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) return { passed: true, days: 0, hours: 0, mins: 0 };
  return {
    passed: false,
    days: Math.floor(diffMs / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diffMs / (1000 * 60 * 60)) % 24),
    mins: Math.floor((diffMs / (1000 * 60)) % 60)
  };
}

// Membuat file HTML Presentasi PPT Offline yang bisa dibuka langsung di laptop proyektor tanpa internet!
function buildStandalonePptHtml(hymnList) {
  const slidesData = [];
  hymnList.forEach((h) => {
    slidesData.push({
      type: 'cover',
      code: h.code,
      title: h.title,
      keySig: h.keySig,
      note: h.note || ''
    });
    h.slides.forEach((s) => {
      slidesData.push({
        type: 'lyric',
        code: h.code,
        title: h.title,
        keySig: h.keySig,
        label: s.label,
        highlight: s.highlight,
        text: s.text
      });
    });
  });

  const safeJson = JSON.stringify(slidesData).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>PPT Kidung SPPN 2026 — Saksi-Saksi Kristus yang Setia</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; background: #0B172A; color: #fff; height: 100vh; display: flex; flex-direction: column; overflow: hidden; user-select: none; }
  .stage { flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 5vw; text-align: center; background: radial-gradient(circle at top right, #1e3a5f, #0b172a 70%); }
  .badge { display: inline-block; padding: 8px 18px; border-radius: 999px; background: rgba(251, 191, 36, 0.18); border: 1px solid rgba(251, 191, 36, 0.45); color: #fcd34d; font-weight: 700; font-size: clamp(14px, 1.6vw, 22px); letter-spacing: 0.06em; margin-bottom: 24px; }
  .title { font-size: clamp(28px, 4.5vw, 64px); font-weight: 900; line-height: 1.15; max-width: 1100px; }
  .sub { margin-top: 18px; font-size: clamp(16px, 2vw, 28px); color: #cbd5e1; }
  .lyric { white-space: pre-line; font-size: clamp(24px, 3.6vw, 52px); font-weight: 700; line-height: 1.48; max-width: 1180px; text-shadow: 0 2px 14px rgba(0,0,0,0.45); }
  .bar { display: flex; justify-content: space-between; align-items: center; padding: 12px 24px; background: rgba(0,0,0,0.45); font-size: 14px; color: #cbd5e1; }
  .btns button { background: rgba(255,255,255,0.14); color: #fff; border: none; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-weight: 700; margin-left: 8px; }
  .btns button:hover { background: rgba(255,255,255,0.28); }
</style>
</head>
<body>
  <div class="stage" id="stage"></div>
  <div class="bar">
    <div id="meta">PPT Kidung SPPN 2026</div>
    <div class="btns">
      <button onclick="prev()">← Sebelumnya</button>
      <button onclick="next()">Berikutnya →</button>
      <button onclick="document.documentElement.requestFullscreen?.()">Layar Penuh</button>
    </div>
  </div>
  <script>
    const slides = ${safeJson};
    let i = 0;
    function render() {
      const s = slides[i];
      const st = document.getElementById('stage');
      if (s.type === 'cover') {
        st.innerHTML = '<div class="badge">' + s.code + ' • ' + s.keySig + '</div><div class="title">' + s.title + '</div><div class="sub">' + s.note + '</div>';
      } else {
        st.innerHTML = '<div class="badge">' + s.code + ' — ' + s.title + ' • ' + s.label + '</div><div class="lyric">' + s.text.replace(/&/g,'&amp;').replace(/</g,'&lt;') + '</div>';
      }
      document.getElementById('meta').textContent = 'Slide ' + (i + 1) + ' / ' + slides.length + ' • Gunakan panah ← → atau Spasi';
    }
    function next() { if (i < slides.length - 1) { i++; render(); } }
    function prev() { if (i > 0) { i--; render(); } }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') next();
      if (e.key === 'ArrowLeft') prev();
    });
    render();
  </script>
</body>
</html>`;
}

// ============================================================================
// 3. KOMPONEN UTAMA: SPPN 2026 SUPER-APP VERSI 2
// ============================================================================

export default function App() {
  // Load state V2 (otomatis simpan di localStorage tersendiri, tidak menimpa V1)
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_V2);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_STATE_V2,
          ...parsed,
          profile: { ...DEFAULT_STATE_V2.profile, ...(parsed.profile || {}) },
          ministry: {
            ...DEFAULT_STATE_V2.ministry,
            ...(parsed.ministry || {}),
            cornerRoster: parsed.ministry?.cornerRoster || DEFAULT_STATE_V2.ministry.cornerRoster
          },
          roomCare: { ...DEFAULT_STATE_V2.roomCare, ...(parsed.roomCare || {}) },
          beritaNotes: { ...DEFAULT_STATE_V2.beritaNotes, ...(parsed.beritaNotes || {}) },
          beritaChecked: parsed.beritaChecked || {},
          hymnsPpt: parsed.hymnsPpt?.length ? parsed.hymnsPpt : INITIAL_HYMNS_PPT
        };
      }
    } catch (err) {
      console.error('Gagal memuat state V2:', err);
    }
    return DEFAULT_STATE_V2;
  });

  // Cek apakah ada data tersimpan dari Versi 1 untuk tombol sinkronisasi
  const hasV1Data = useMemo(() => {
    try {
      return Boolean(localStorage.getItem(STORAGE_KEY_V1));
    } catch {
      return false;
    }
  }, []);

  // --- STATE LOGIN BERBASIS PERAN (RBAC) ---
  const [session, setSession] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SESSION);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.loggedIn) return parsed;
      }
    } catch {
      // Abaikan jika sesi belum ada
    }
    return { loggedIn: false, userName: '', roleId: 'koordinator', loginAt: '' };
  });
  const [loginRole, setLoginRole] = useState('koordinator');
  const [loginName, setLoginName] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');

  // --- STATE DATABASE REALTIME TERPUSAT (LOKAL MULTI-TAB + CLOUD CONNECTOR) ---
  const [syncConfig, setSyncConfig] = useState(() => {
    try {
      // Prioritas 1: Link undangan otomatis ?db=...&room=...&provider=...
      const params = new URLSearchParams(window.location.search);
      const urlDb = params.get('db');
      const urlRoom = params.get('room');
      const urlProvider = params.get('provider') === 'custom_api' ? 'custom_api' : 'firebase';
      if (urlDb) {
        const autoCfg = {
          mode: 'cloud',
          provider: urlProvider,
          dbUrl: urlDb.replace(/\/+$/, ''),
          roomCode: (urlRoom || DEFAULT_ROOM_CODE).replace(/[^a-zA-Z0-9_-]/g, ''),
          apiKey: params.get('key') || ''
        };
        localStorage.setItem(STORAGE_KEY_SYNC_CFG, JSON.stringify(autoCfg));
        return autoCfg;
      }
      // Prioritas 2: Konfigurasi tersimpan di perangkat
      const saved = localStorage.getItem(STORAGE_KEY_SYNC_CFG);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { provider: 'firebase', apiKey: '', ...parsed };
      }
      // Prioritas 3: Default Env Var / Config Vercel
      if (DEFAULT_CLOUD_DB_URL) {
        return {
          mode: 'cloud',
          provider: 'firebase',
          dbUrl: DEFAULT_CLOUD_DB_URL.replace(/\/+$/, ''),
          roomCode: DEFAULT_ROOM_CODE,
          apiKey: ''
        };
      }
    } catch {
      // Abaikan
    }
    return { mode: 'local', provider: 'firebase', dbUrl: '', roomCode: DEFAULT_ROOM_CODE, apiKey: '' };
  });

  const [syncStatus, setSyncStatus] = useState('local'); // 'local' | 'connecting' | 'connected' | 'error'
  const [lastSyncTime, setLastSyncTime] = useState('');
  const [syncLatencyMs, setSyncLatencyMs] = useState(null);
  const [streamActive, setStreamActive] = useState(false);
  const [pendingPushCount, setPendingPushCount] = useState(0);
  const [isBrowserOnline, setIsBrowserOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [rolePins, setRolePins] = useState(() => {
    try {
      const shared = JSON.parse(localStorage.getItem(STORAGE_KEY_SHARED) || 'null');
      if (shared?.rolePins) return { ...DEFAULT_ROLE_PINS, ...shared.rolePins };
    } catch {
      // Abaikan
    }
    return DEFAULT_ROLE_PINS;
  });
  const [activityLog, setActivityLog] = useState(() => {
    try {
      const shared = JSON.parse(localStorage.getItem(STORAGE_KEY_SHARED) || 'null');
      if (shared?.activityLog) return shared.activityLog;
    } catch {
      // Abaikan
    }
    return [
      {
        id: 'init-1',
        time: 'Sistem',
        user: 'SPPN 2026',
        roleLabel: 'Pusat Data',
        action: 'Workspace terpusat siap digunakan. Login sesuai peran untuk mulai memperbarui data.'
      }
    ];
  });
  const [onlineMembers, setOnlineMembers] = useState({});
  const [localRevision, setLocalRevision] = useState(0);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncModalTab, setSyncModalTab] = useState('live'); // 'live' | 'cloud' | 'pins'
  const [cloudUrlInput, setCloudUrlInput] = useState(syncConfig.dbUrl || '');
  const [roomCodeInput, setRoomCodeInput] = useState(syncConfig.roomCode || DEFAULT_ROOM_CODE);
  const [providerInput, setProviderInput] = useState(syncConfig.provider || 'firebase');
  const [apiKeyInput, setApiKeyInput] = useState(syncConfig.apiKey || '');

  const lastSyncedTsRef = useRef(0);
  const channelRef = useRef(null);
  const pendingPayloadRef = useRef(null);

  // 5 Tab Navigasi Sederhana & Terstruktur
  const [activeTab, setActiveTab] = useState('home'); // home | flow | ftti | ppt | prep
  const [flowSubTab, setFlowSubTab] = useState('schedule'); // schedule | timer | room
  const [pptSubTab, setPptSubTab] = useState('presenter'); // presenter | berita
  const [prepSubTab, setPrepSubTab] = useState('packing'); // packing | transport | rules

  // UI Helper States
  const [toast, setToast] = useState(null);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');

  // Schedule States
  const [selectedDay, setSelectedDay] = useState('24');
  const [scheduleFilter, setScheduleFilter] = useState('all');
  const [editingNoteId, setEditingNoteId] = useState(null);

  // Timer 45' States
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GROUP_STUDY_PHASES[0].durationSec);
  const [timerRunning, setTimerRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [teamMemberCount, setTeamMemberCount] = useState(5);

  // PPT Kidung States
  const [selectedHymnId, setSelectedHymnId] = useState('s603');
  const [slideIndex, setSlideIndex] = useState(0); // 0 = Cover Slide, 1..N = Bait
  const [pptTheme, setPptTheme] = useState('navy');
  const [pptFontScale, setPptFontScale] = useState(2); // 1=Normal, 2=Besar, 3=Proyektor XL
  const [isFullscreenPpt, setIsFullscreenPpt] = useState(false);
  const [memorizeMode, setMemorizeMode] = useState(false);
  const [revealedSlide, setRevealedSlide] = useState(false);
  const [editingHymnModal, setEditingHymnModal] = useState(false);
  const [editHymnForm, setEditHymnForm] = useState({ id: '', code: '', title: '', keySig: '', category: 'Wajib FTTI', note: '', rawSlides: '' });
  const [hymnFilter, setHymnFilter] = useState('all');
  const touchStartX = useRef(null);

  // Handout Berita States
  const [selectedBeritaId, setSelectedBeritaId] = useState(1);

  // Prep & Form States
  const [packingFilter, setPackingFilter] = useState('all');
  const [newPackingName, setNewPackingName] = useState('');
  const [newPackingCat, setNewPackingCat] = useState('Pribadi');
  const [openRuleId, setOpenRuleId] = useState('A');
  const [newPrayerText, setNewPrayerText] = useState('');
  const [newShepherdName, setNewShepherdName] = useState('');
  const [newShepherdInfo, setNewShepherdInfo] = useState('');
  const [newCoordTask, setNewCoordTask] = useState('');
  const [nowTick, setNowTick] = useState(Date.now());

  const fileInputRef = useRef(null);

  // Simpan otomatis ke localStorage V2
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(data));
    } catch (err) {
      console.error('Gagal menyimpan V2:', err);
    }
  }, [data]);

  // Simpan sesi login & konfigurasi sinkronisasi
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(session));
    } catch {
      // Abaikan
    }
  }, [session]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SYNC_CFG, JSON.stringify(syncConfig));
    } catch {
      // Abaikan
    }
  }, [syncConfig]);

  // Helper Hak Akses Peran (RBAC)
  const currentRoleObj = useMemo(
    () => TEAM_ROLES.find((r) => r.id === session.roleId) || TEAM_ROLES[TEAM_ROLES.length - 1],
    [session.roleId]
  );

  const canEditSection = useCallback(
    (sectionKey) => {
      if (!session.loggedIn) return false;
      if (session.roleId === 'koordinator') return true;
      return currentRoleObj.editable.includes(sectionKey);
    },
    [session.loggedIn, session.roleId, currentRoleObj]
  );

  // Mencatat aktivitas tim & memicu sinkronisasi terpusat (tanpa menimpa data pribadi pengguna lain)
  const logTeamAction = useCallback(
    (actionText) => {
      const nowStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: nowStr,
        user: session.userName || currentRoleObj.pic,
        roleLabel: currentRoleObj.label,
        action: actionText
      };
      setActivityLog((prev) => [entry, ...prev].slice(0, 40));
      setLocalRevision((r) => r + 1);
    },
    [session.userName, currentRoleObj]
  );

  // Menerapkan data terpusat yang masuk dari perangkat/tab lain (hanya data bersama tim)
  const applyIncomingSharedPayload = useCallback((payload) => {
    if (!payload || !payload.updatedAt) return;
    if (payload.updatedAt <= lastSyncedTsRef.current) return;
    lastSyncedTsRef.current = payload.updatedAt;

    setData((prev) => ({
      ...prev,
      ministry: payload.ministry ? { ...prev.ministry, ...payload.ministry } : prev.ministry,
      hymnsPpt: payload.hymnsPpt?.length ? payload.hymnsPpt : prev.hymnsPpt,
      roomCare: {
        ...prev.roomCare,
        shepherdingLogs: payload.shepherdingLogs || prev.roomCare.shepherdingLogs
      }
    }));
    if (payload.activityLog) setActivityLog(payload.activityLog);
    if (payload.rolePins) setRolePins((prev) => ({ ...prev, ...payload.rolePins }));
    if (payload.onlineMembers) setOnlineMembers(payload.onlineMembers);
    setLastSyncTime(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  }, []);

  // Muat snapshot database lokal bersama saat pertama kali aplikasi dibuka
  useEffect(() => {
    try {
      const rawShared = localStorage.getItem(STORAGE_KEY_SHARED);
      if (rawShared) {
        const parsed = JSON.parse(rawShared);
        applyIncomingSharedPayload(parsed);
      }
    } catch {
      // Abaikan
    }
  }, [applyIncomingSharedPayload]);

  // ENGINE 1: Sinkronisasi Lokal Real-Time antar Tab/Jendela via BroadcastChannel & Storage Event
  useEffect(() => {
    let bc = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel(REALTIME_CHANNEL_NAME);
        channelRef.current = bc;
        bc.onmessage = (ev) => {
          if (ev.data?.type === 'TEAM_SYNC') {
            applyIncomingSharedPayload(ev.data.payload);
          }
        };
      }
    } catch {
      // BroadcastChannel tidak didukung di beberapa browser lama
    }

    const onStorage = (e) => {
      if (e.key === STORAGE_KEY_SHARED && e.newValue) {
        try {
          applyIncomingSharedPayload(JSON.parse(e.newValue));
        } catch {
          // Abaikan
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      if (bc) bc.close();
    };
  }, [applyIncomingSharedPayload]);

  // Helper membangun endpoint konektor (Firebase RTDB atau Custom Vercel API)
  const buildCloudEndpoint = useCallback((cfg) => {
    const base = (cfg.dbUrl || '').replace(/\/+$/, '');
    const room = (cfg.roomCode || 'SPPN2026').replace(/[^a-zA-Z0-9_-]/g, '');
    if (cfg.provider === 'custom_api') {
      const sep = base.includes('?') ? '&' : '?';
      return `${base}${sep}room=${encodeURIComponent(room)}`;
    }
    return `${base}/sppn_rooms/${room}.json`;
  }, []);

  // Fungsi dorong data ke Cloud dengan pengukuran latensi & antrean otomatis saat offline
  const pushPayloadToCloud = useCallback(
    async (payload, cfg = syncConfig) => {
      if (cfg.mode !== 'cloud' || !cfg.dbUrl) return false;
      const endpoint = buildCloudEndpoint(cfg);
      const headers = { 'Content-Type': 'application/json' };
      if (cfg.provider === 'custom_api' && cfg.apiKey) {
        headers.Authorization = `Bearer ${cfg.apiKey}`;
      }
      const started = performance.now();
      try {
        const res = await fetch(endpoint, {
          method: 'PUT',
          headers,
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setSyncLatencyMs(Math.round(performance.now() - started));
        setSyncStatus('connected');
        pendingPayloadRef.current = null;
        setPendingPushCount(0);
        setLastSyncTime(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        return true;
      } catch {
        // Simpan ke antrean offline agar otomatis terkirim saat sinyal kembali stabil
        pendingPayloadRef.current = payload;
        setPendingPushCount(1);
        setSyncStatus('error');
        return false;
      }
    },
    [syncConfig, buildCloudEndpoint]
  );

  // Deteksi otomatis status online/offline HP (mis. di tol Jakarta–Bandung) & kirim ulang antrean
  useEffect(() => {
    const onOnline = () => {
      setIsBrowserOnline(true);
      if (pendingPayloadRef.current && syncConfig.mode === 'cloud') {
        pushPayloadToCloud(pendingPayloadRef.current, syncConfig).then((ok) => {
          if (ok) showToast('Sinyal kembali! Perubahan offline berhasil disinkronkan ke Cloud.');
        });
      }
    };
    const onOffline = () => {
      setIsBrowserOnline(false);
      if (syncConfig.mode === 'cloud') setSyncStatus('error');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [syncConfig, pushPayloadToCloud]);

  // Kirim pembaruan data bersama setiap kali localRevision bertambah
  useEffect(() => {
    if (localRevision === 0) return;
    const nowTs = Date.now();
    lastSyncedTsRef.current = nowTs;

    const memberKey = `${session.roleId}_${(session.userName || 'user').replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) || 'anon'}`;
    const updatedPresence = {
      ...onlineMembers,
      [memberKey]: {
        name: session.userName || currentRoleObj.pic,
        roleId: session.roleId,
        roleLabel: currentRoleObj.label,
        lastSeen: nowTs
      }
    };
    setOnlineMembers(updatedPresence);

    const payload = {
      updatedAt: nowTs,
      ministry: data.ministry,
      hymnsPpt: data.hymnsPpt,
      shepherdingLogs: data.roomCare.shepherdingLogs,
      activityLog,
      rolePins,
      onlineMembers: updatedPresence
    };

    try {
      localStorage.setItem(STORAGE_KEY_SHARED, JSON.stringify(payload));
      channelRef.current?.postMessage({ type: 'TEAM_SYNC', payload });
      setLastSyncTime(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch {
      // Abaikan
    }

    // Jika mode Cloud aktif, kirim via Konektor Cloud (dengan antrean otomatis jika offline)
    if (syncConfig.mode === 'cloud' && syncConfig.dbUrl) {
      pushPayloadToCloud(payload, syncConfig);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localRevision]);

  // ENGINE 2: Konektor Cloud Real-Time (SSE Streaming Instan + Auto-Fallback Polling)
  useEffect(() => {
    if (syncConfig.mode !== 'cloud' || !syncConfig.dbUrl) {
      setSyncStatus('local');
      setStreamActive(false);
      return;
    }

    let cancelled = false;
    let eventSource = null;
    const endpoint = buildCloudEndpoint(syncConfig);

    const pullCloudSnapshot = async () => {
      const headers = {};
      if (syncConfig.provider === 'custom_api' && syncConfig.apiKey) {
        headers.Authorization = `Bearer ${syncConfig.apiKey}`;
      }
      const started = performance.now();
      try {
        const res = await fetch(endpoint, { cache: 'no-store', headers });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const remote = await res.json();
        if (!cancelled) {
          setSyncLatencyMs(Math.round(performance.now() - started));
          setSyncStatus('connected');
          if (remote && remote.updatedAt) {
            applyIncomingSharedPayload(remote);
          }
          // Jika ada antrean offline tertunda, segera kirim saat koneksi pulih
          if (pendingPayloadRef.current) {
            pushPayloadToCloud(pendingPayloadRef.current, syncConfig);
          }
        }
      } catch {
        if (!cancelled) setSyncStatus('error');
      }
    };

    setSyncStatus('connecting');
    pullCloudSnapshot();

    // Aktifkan True Real-Time SSE Streaming khusus Firebase RTDB (pembaruan < 500ms)
    if (syncConfig.provider === 'firebase' && typeof EventSource !== 'undefined') {
      try {
        eventSource = new EventSource(endpoint);
        eventSource.addEventListener('open', () => {
          if (!cancelled) {
            setStreamActive(true);
            setSyncStatus('connected');
          }
        });
        eventSource.addEventListener('put', (ev) => {
          if (cancelled) return;
          try {
            const msg = JSON.parse(ev.data);
            if (msg?.path === '/' && msg?.data?.updatedAt) {
              applyIncomingSharedPayload(msg.data);
              setSyncStatus('connected');
            }
          } catch {
            // Abaikan paket non-JSON
          }
        });
        eventSource.addEventListener('error', () => {
          if (!cancelled) setStreamActive(false);
        });
      } catch {
        setStreamActive(false);
      }
    }

    // Fallback polling berkala (hemat kuota saat SSE aktif, cepat saat fallback)
    const timer = setInterval(pullCloudSnapshot, syncConfig.provider === 'firebase' ? 6000 : 4000);
    return () => {
      cancelled = true;
      clearInterval(timer);
      if (eventSource) eventSource.close();
      setStreamActive(false);
    };
  }, [
    syncConfig.mode,
    syncConfig.provider,
    syncConfig.dbUrl,
    syncConfig.roomCode,
    syncConfig.apiKey,
    buildCloudEndpoint,
    applyIncomingSharedPayload,
    pushPayloadToCloud
  ]);

  // Refresh hitung mundur setiap 30 detik
  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  // Toast notifikasi ramah pengguna
  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  // Loop Smart Timer 45 Menit
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          playChimeSound(soundEnabled);
          if (phaseIndex < GROUP_STUDY_PHASES.length - 1) {
            const nextIdx = phaseIndex + 1;
            setPhaseIndex(nextIdx);
            showToast(`Berpindah ke ${GROUP_STUDY_PHASES[nextIdx].title}`);
            return GROUP_STUDY_PHASES[nextIdx].durationSec;
          }
          setTimerRunning(false);
          showToast('Sesi Group Belajar 45 Menit selesai! Puji Tuhan!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, phaseIndex, soundEnabled, showToast]);

  // Data Kidung Aktif & Navigasi Keyboard PPT
  const activeHymn = useMemo(
    () => data.hymnsPpt.find((h) => h.id === selectedHymnId) || data.hymnsPpt[0],
    [data.hymnsPpt, selectedHymnId]
  );
  const totalSlidesInHymn = (activeHymn?.slides?.length || 0) + 1; // +1 Cover slide

  const goNextSlide = useCallback(() => {
    setRevealedSlide(false);
    setSlideIndex((prev) => Math.min(totalSlidesInHymn - 1, prev + 1));
  }, [totalSlidesInHymn]);

  const goPrevSlide = useCallback(() => {
    setRevealedSlide(false);
    setSlideIndex((prev) => Math.max(0, prev - 1));
  }, []);

  // Shortcut keyboard (PPT arrows & Ctrl+K search)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSearchModal((v) => !v);
        return;
      }
      if (isFullscreenPpt) {
        if (e.key === 'ArrowRight' || e.key === ' ') {
          e.preventDefault();
          goNextSlide();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goPrevSlide();
        } else if (e.key === 'Escape') {
          setIsFullscreenPpt(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreenPpt, goNextSlide, goPrevSlide]);

  // ============================================================================
  // 4. KALKULASI PROGRES & RINGKASAN CERDAS
  // ============================================================================

  const metrics = useMemo(() => {
    const packedCount = data.packing.filter((i) => i.packed).length;
    const packingPct = data.packing.length ? Math.round((packedCount / data.packing.length) * 100) : 0;

    const doneSched = data.schedule.filter((s) => s.status === 'done').length;
    const schedulePct = data.schedule.length ? Math.round((doneSched / data.schedule.length) * 100) : 0;

    const minDone =
      data.ministry.coordinator.tasks.filter((t) => t.done).length +
      data.ministry.musicChoir.tasks.filter((t) => t.done).length +
      data.ministry.camera.tasks.filter((t) => t.done).length +
      data.ministry.fttCorner.filter((c) => c.status === 'ready').length +
      data.ministry.musicChoir.songs.filter((s) => s.status === 'hafal').length +
      data.ministry.testimonies.filter((t) => t.status === 'ready').length +
      data.ministry.gt.members.filter((m) => m.ready).length;

    const minTotal =
      data.ministry.coordinator.tasks.length +
      data.ministry.musicChoir.tasks.length +
      data.ministry.camera.tasks.length +
      data.ministry.fttCorner.length +
      data.ministry.musicChoir.songs.length +
      data.ministry.testimonies.length +
      data.ministry.gt.members.length;

    const ministryPct = minTotal ? Math.round((minDone / minTotal) * 100) : 0;

    const prayerChecks = data.prayerDays.reduce(
      (acc, d) => acc + (d.ledBySpirit ? 1 : 0) + (d.noFoothold ? 1 : 0),
      0
    );
    const prayerPct = Math.round((prayerChecks / (data.prayerDays.length * 2)) * 100);
    const overallReadiness = Math.round((packingPct + ministryPct + (data.prohibitedVerified ? 100 : 0)) / 3);

    const nextAgenda =
      data.schedule.find((s) => s.status === 'active') ||
      data.schedule.find((s) => s.status === 'todo') ||
      data.schedule[data.schedule.length - 1];

    return {
      packedCount,
      totalPack: data.packing.length,
      packingPct,
      doneSched,
      totalSched: data.schedule.length,
      schedulePct,
      minDone,
      minTotal,
      ministryPct,
      prayerChecks,
      prayerPct,
      overallReadiness,
      nextAgenda
    };
  }, [data]);

  const countdownTarget =
    data.profile.kloter === 'kloter1'
      ? { label: 'Kloter 1 (FTTI)', date: '2026-12-22T07:00:00+07:00', info: 'Selasa, 22 Des 2026' }
      : { label: 'Kloter 2 (Hall 3)', date: '2026-12-24T09:30:00+07:00', info: 'Kamis, 24 Des • 09.30 WIB' };
  const countdown = useMemo(() => getCountdownInfo(countdownTarget.date), [countdownTarget.date, nowTick]);

  // Generator teks laporan progres FTTI siap tempel ke WhatsApp
  const whatsappReportText = useMemo(() => {
    const cornerLines = data.ministry.fttCorner
      .map((c) => `  - ${c.item}: ${c.status === 'ready' ? '✅ Siap' : c.status === 'review' ? '🔍 Review' : '📝 Proses'} (${c.note})`)
      .join('\n');
    const songLines = data.ministry.musicChoir.songs
      .map((s) => `  - ${s.title}: ${s.status === 'hafal' ? '✅ Hafal' : '🎵 Proses'}`)
      .join('\n');
    const testLines = data.ministry.testimonies
      .map((t) => `  - ${t.gender}: ${t.name || '(belum diisi)'} [${t.status === 'ready' ? 'Siap' : 'Persiapan'}]`)
      .join('\n');
    const gtReady = data.ministry.gt.members.filter((m) => m.ready).length;

    return `*LAPORAN PROGRES PELAYANAN FTTI — SPPN 2026*
Tema: _Saksi-Saksi Kristus yang Setia_
Progres Keseluruhan FTTI: *${metrics.ministryPct}%* (${metrics.minDone}/${metrics.minTotal})

1. *Koordinator:* ${data.ministry.coordinator.pic}
2. *Musik & Choir:* ${data.ministry.musicChoir.pics} (Koord: ${data.ministry.musicChoir.coordination})
${songLines}
3. *Tim GT:* ${data.ministry.gt.leader} + ${gtReady}/7 Sdra/i siap (Koord: ${data.ministry.gt.coordination})
4. *FTT Corner:*
${cornerLines}
5. *Kamera:* ${data.ministry.camera.pics} (${data.ministry.camera.tasks.filter((t) => t.done).length}/${data.ministry.camera.tasks.length} siap)
6. *Kesaksian (1 Sdra & 2 Sdri):*
${testLines}

_Beban doa: Sepanjang 5 hari di Bandung tetap dipimpin oleh Roh & Iblis tidak mendapat tumpuan._ 🙏`;
  }, [data.ministry, metrics]);

  // Pencarian Global Cerdas
  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    data.hymnsPpt.forEach((h) => {
      if (
        h.title.toLowerCase().includes(q) ||
        h.code.toLowerCase().includes(q) ||
        h.slides.some((s) => s.text.toLowerCase().includes(q))
      ) {
        results.push({ type: 'PPT Kidung', title: `${h.code} — ${h.title}`, sub: h.note, action: () => openHymnInPpt(h.id) });
      }
    });
    BERITA_DATA.forEach((b) => {
      if (b.title.toLowerCase().includes(q) || b.fokus.toLowerCase().includes(q) || b.verses.toLowerCase().includes(q)) {
        results.push({
          type: 'Berita',
          title: b.title,
          sub: b.verses,
          action: () => {
            setSelectedBeritaId(b.id);
            setPptSubTab('berita');
            setActiveTab('ppt');
          }
        });
      }
    });
    data.schedule.forEach((s) => {
      if (s.title.toLowerCase().includes(q) || s.detail.toLowerCase().includes(q)) {
        results.push({
          type: 'Jadwal',
          title: `${s.time} • ${s.title}`,
          sub: s.detail,
          action: () => {
            setSelectedDay(s.day);
            setFlowSubTab('schedule');
            setActiveTab('flow');
          }
        });
      }
    });
    data.packing.forEach((p) => {
      if (p.name.toLowerCase().includes(q)) {
        results.push({
          type: 'Packing',
          title: p.name,
          sub: `${p.cat} • ${p.packed ? 'Sudah siap' : 'Belum masuk tas'}`,
          action: () => {
            setPrepSubTab('packing');
            setActiveTab('prep');
          }
        });
      }
    });
    return results.slice(0, 12);
  }, [globalQuery, data]);

  // ============================================================================
  // 5. HANDLER AKSI (Mutasi State, PPT Editor, Migrasi V1, Backup)
  // ============================================================================

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    const role = TEAM_ROLES.find((r) => r.id === loginRole) || TEAM_ROLES[0];
    const expectedPin = rolePins[role.id] || '';
    if (expectedPin && loginPin.trim() !== expectedPin) {
      setLoginError(`PIN untuk peran ${role.label} tidak sesuai. Silakan cek PIN dengan Koordinator.`);
      return;
    }
    const finalName = loginName.trim() || role.pic;
    setSession({
      loggedIn: true,
      userName: finalName,
      roleId: role.id,
      loginAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    });
    setData((prev) => ({
      ...prev,
      profile: { ...prev.profile, name: finalName }
    }));
    setLoginError('');
    setLoginPin('');
    setLocalRevision((r) => r + 1);
    showToast(`Selamat datang, ${finalName} (${role.label})!`);
  };

  const handleLogout = () => {
    setSession({ loggedIn: false, userName: '', roleId: 'koordinator', loginAt: '' });
    setLoginError('');
    showToast('Anda telah keluar dari sesi peran.');
  };

  const connectToCloudDb = async (e) => {
    e.preventDefault();
    const cleanUrl = cloudUrlInput.trim().replace(/\/+$/, '');
    const cleanRoom = (roomCodeInput.trim() || DEFAULT_ROOM_CODE).replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleanUrl.startsWith('https://') && !cleanUrl.startsWith('/api/')) {
      showToast('URL harus diawali https:// (Firebase) atau /api/ (Vercel API).');
      return;
    }
    const candidateCfg = {
      mode: 'cloud',
      provider: providerInput,
      dbUrl: cleanUrl,
      roomCode: cleanRoom,
      apiKey: apiKeyInput.trim()
    };
    setSyncStatus('connecting');
    const started = performance.now();
    try {
      const headers = {};
      if (candidateCfg.provider === 'custom_api' && candidateCfg.apiKey) {
        headers.Authorization = `Bearer ${candidateCfg.apiKey}`;
      }
      const testRes = await fetch(buildCloudEndpoint(candidateCfg), { cache: 'no-store', headers });
      if (!testRes.ok) throw new Error('Akses ditolak');
      const existingRemote = await testRes.json();
      setSyncLatencyMs(Math.round(performance.now() - started));
      setSyncConfig(candidateCfg);
      setSyncStatus('connected');
      if (existingRemote && existingRemote.updatedAt) {
        applyIncomingSharedPayload(existingRemote);
        showToast('Konektor aktif! Data tim terbaru berhasil ditarik dari Cloud.');
      } else {
        // Jika ruang masih kosong di cloud, unggah data saat ini sebagai inisialisasi
        setLocalRevision((r) => r + 1);
        showToast('Konektor aktif & ruang database tim berhasil diinisialisasi!');
      }
    } catch {
      setSyncStatus('error');
      showToast('Gagal terhubung. Cek URL serta pastikan Rules Firebase sudah disetel izinkan baca/tulis.');
    }
  };

  const forceSyncNow = async () => {
    if (syncConfig.mode !== 'cloud' || !syncConfig.dbUrl) {
      showToast('Mode Lokal aktif — semua tab di perangkat ini sudah otomatis sinkron.');
      return;
    }
    setSyncStatus('connecting');
    const started = performance.now();
    try {
      const headers = {};
      if (syncConfig.provider === 'custom_api' && syncConfig.apiKey) {
        headers.Authorization = `Bearer ${syncConfig.apiKey}`;
      }
      const res = await fetch(buildCloudEndpoint(syncConfig), { cache: 'no-store', headers });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const remote = await res.json();
      setSyncLatencyMs(Math.round(performance.now() - started));
      setSyncStatus('connected');
      if (remote && remote.updatedAt) {
        applyIncomingSharedPayload(remote);
      }
      if (pendingPayloadRef.current) {
        await pushPayloadToCloud(pendingPayloadRef.current, syncConfig);
      }
      showToast(`Sinkronisasi sukses (${Math.round(performance.now() - started)} ms)!`);
    } catch {
      setSyncStatus('error');
      showToast('Gagal menghubungi server. Periksa koneksi internet Anda.');
    }
  };

  const getMagicInviteUrl = () => {
    if (syncConfig.mode !== 'cloud' || !syncConfig.dbUrl) return '';
    const base = `${window.location.origin}${window.location.pathname}`;
    const qs = new URLSearchParams({
      db: syncConfig.dbUrl,
      room: syncConfig.roomCode || 'SPPN2026'
    });
    if (syncConfig.provider === 'custom_api') qs.set('provider', 'custom_api');
    return `${base}?${qs.toString()}`;
  };

  const copyMagicInviteLink = () => {
    const link = getMagicInviteUrl();
    if (!link) {
      showToast('Hubungkan ke Cloud Database terlebih dahulu untuk membuat Link Undangan.');
      return;
    }
    copyText(link, 'Link Undangan Tim (Auto-Sync)');
  };

  const shareInviteToWhatsApp = () => {
    const link = getMagicInviteUrl();
    if (!link) {
      showToast('Hubungkan konektor Cloud terlebih dahulu sebelum membagikan ke WA.');
      return;
    }
    const msg = `*UNDANGAN WORKSPACE REAL-TIME SPPN 2026*
Tema: _Saksi-Saksi Kristus yang Setia_

Silakan buka tautan di bawah ini (langsung terhubung otomatis ke Database Live Tim):
${link}

*Panduan Masuk:*
1. Pilih peran pelayanan Anda & tulis nama.
2. Masukkan PIN divisi (Koordinator: ${rolePins.koordinator}, Musik: ${rolePins.musik}, GT: ${rolePins.gt}, Corner: ${rolePins.corner}, Kamera: ${rolePins.kamera}, Kesaksian: ${rolePins.kesaksian}, Peserta: tanpa PIN).
3. Pasang ke Layar Utama HP agar cepat dibuka selama di Bandung.

Sampai bertemu di Hall 1 Bandung! 🙏`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const openHymnInPpt = (hymnId, fullscreen = false) => {
    setSelectedHymnId(hymnId);
    setSlideIndex(0);
    setRevealedSlide(false);
    setPptSubTab('presenter');
    setActiveTab('ppt');
    if (fullscreen) setIsFullscreenPpt(true);
  };

  const openEditHymnModal = (hymn = null) => {
    if (hymn) {
      const raw = hymn.slides
        .map((s) => `[${s.label}${s.highlight ? ' *' : ''}]\n${s.text}`)
        .join('\n\n');
      setEditHymnForm({
        id: hymn.id,
        code: hymn.code,
        title: hymn.title,
        keySig: hymn.keySig,
        category: hymn.category,
        note: hymn.note,
        rawSlides: raw
      });
    } else {
      setEditHymnForm({
        id: '',
        code: 'BARU',
        title: '',
        keySig: 'C 4/4',
        category: 'Tambahan',
        note: 'Kidung tambahan SPPN 2026',
        rawSlides: '[Bait 1]\nTulis lirik bait pertama di sini...\n\n[Koor *]\nTulis lirik koor di sini...'
      });
    }
    setEditingHymnModal(true);
  };

  const saveHymnSlides = (e) => {
    e.preventDefault();
    if (!editHymnForm.title.trim()) return;
    const blocks = editHymnForm.rawSlides
      .split(/\n\s*\n/)
      .map((b) => b.trim())
      .filter(Boolean);

    const parsedSlides = blocks.map((block, idx) => {
      const lines = block.split('\n');
      const headerMatch = lines[0].match(/^\[(.+)\]$/);
      if (headerMatch) {
        const rawLabel = headerMatch[1].trim();
        const isHighlight = rawLabel.endsWith('*');
        return {
          label: isHighlight ? rawLabel.slice(0, -1).trim() : rawLabel,
          highlight: isHighlight,
          text: lines.slice(1).join('\n').trim() || '(Kosong)'
        };
      }
      return { label: `Slide ${idx + 1}`, highlight: false, text: block };
    });

    const hymnObj = {
      id: editHymnForm.id || `custom-${Date.now()}`,
      code: editHymnForm.code.trim() || 'KIDUNG',
      title: editHymnForm.title.trim(),
      keySig: editHymnForm.keySig.trim() || '-',
      category: editHymnForm.category,
      note: editHymnForm.note.trim(),
      slides: parsedSlides.length ? parsedSlides : [{ label: 'Bait 1', highlight: false, text: '(Belum ada lirik)' }]
    };

    setData((prev) => {
      const exists = prev.hymnsPpt.some((h) => h.id === hymnObj.id);
      return {
        ...prev,
        hymnsPpt: exists
          ? prev.hymnsPpt.map((h) => (h.id === hymnObj.id ? hymnObj : h))
          : [hymnObj, ...prev.hymnsPpt]
      };
    });
    setSelectedHymnId(hymnObj.id);
    setSlideIndex(0);
    setEditingHymnModal(false);
    logTeamAction(`Memperbarui deck PPT Kidung: ${hymnObj.code} — ${hymnObj.title}`);
    showToast(`Slide PPT "${hymnObj.title}" berhasil disimpan & disinkronkan!`);
  };

  const downloadOfflinePptHtml = (onlyCurrent = false) => {
    try {
      const list = onlyCurrent ? [activeHymn] : data.hymnsPpt;
      const html = buildStandalonePptHtml(list);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = onlyCurrent
        ? `PPT-${activeHymn.code.replace(/\s+/g, '')}-${activeHymn.title.slice(0, 20).replace(/\s+/g, '_')}.html`
        : 'PPT-Semua-Kidung-SPPN-2026.html';
      a.click();
      URL.revokeObjectURL(url);
      showToast('File PPT Offline (.html) siap dibuka di laptop proyektor!');
    } catch {
      showToast('Gagal mengunduh file presentasi.');
    }
  };

  const migrateFromV1 = () => {
    try {
      const rawV1 = localStorage.getItem(STORAGE_KEY_V1);
      if (!rawV1) {
        showToast('Tidak ditemukan data tersimpan dari Versi 1.');
        return;
      }
      const v1 = JSON.parse(rawV1);
      setData((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...(v1.profile || {}) },
        prayerDays: v1.prayerDays || prev.prayerDays,
        customPrayers: v1.customPrayers || prev.customPrayers,
        packing: v1.packing || prev.packing,
        prohibitedVerified: v1.prohibitedVerified ?? prev.prohibitedVerified,
        beritaNotes: { ...prev.beritaNotes, ...(v1.beritaNotes || {}) },
        roomCare: { ...prev.roomCare, ...(v1.roomCare || {}) },
        ministry: {
          ...prev.ministry,
          ...(v1.ministry || {}),
          cornerRoster: prev.ministry.cornerRoster
        }
      }));
      showToast('Data progres dari Versi 1 berhasil disinkronkan ke Versi 2!');
    } catch {
      showToast('Gagal menyinkronkan data dari Versi 1.');
    }
  };

  const copyText = (text, label) => {
    try {
      navigator.clipboard.writeText(text);
      showToast(`${label} berhasil disalin!`);
    } catch {
      showToast('Tidak dapat menyalin otomatis di perangkat ini.');
    }
  };

  const handleExportJSON = () => {
    try {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SPPN-2026-V2-Backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup data V2 berhasil diunduh.');
    } catch {
      showToast('Gagal ekspor backup.');
    }
  };

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed && parsed.schedule && parsed.ministry) {
          setData({ ...DEFAULT_STATE_V2, ...parsed });
          showToast('Backup berhasil dipulihkan!');
        } else {
          showToast('Format file backup tidak cocok.');
        }
      } catch {
        showToast('File JSON rusak atau tidak valid.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Helper warna tema V2 (bersih, lega, kontras tinggi, nyaman dibaca)
  const isDark = data.darkMode;
  const surface = isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-200/90';
  const surfaceSoft = isDark ? 'bg-slate-800/70 border-slate-700/80' : 'bg-stone-50 border-stone-200/80';
  const textMain = isDark ? 'text-slate-100' : 'text-slate-900';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';

  const navTabs = [
    { id: 'home', label: 'Beranda', icon: LayoutDashboard },
    { id: 'flow', label: 'Jadwal & 45\'', icon: Calendar },
    { id: 'ftti', label: 'Tim FTTI', icon: Users },
    { id: 'ppt', label: 'PPT & Berita', icon: Presentation },
    { id: 'prep', label: 'Persiapan', icon: Backpack }
  ];

  // ============================================================================
  // 6. RENDERER SETIAP MODUL UTAMA (BERSIH & MUDAH DIAKSES)
  // ============================================================================

  // --- A. BERANDA (RINGKASAN CERDAS & AKSI CEPAT 1-KLIK) ---
  const renderHome = () => (
    <div className="space-y-6">
      {/* Banner Utama Elegan & Informatif */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F2440] via-[#1C3B63] to-[#7C4A1D] p-6 text-white shadow-xl sm:p-7">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-wide text-amber-200">
                <Sparkles className="h-3.5 w-3.5" /> SPPN 2026 • VERSI 2
              </span>
              <span className="rounded-full bg-emerald-400/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
                Kesiapan Total: {metrics.overallReadiness}%
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              Saksi-Saksi Kristus yang Setia
            </h1>
            <p className="text-sm text-slate-200">
              Hall 1 Bandung (Jl. Katapang No. 11) • 24–26 Desember 2026
            </p>
          </div>

          {/* Kartu Hitung Mundur Kloter */}
          <div className="rounded-2xl border border-white/15 bg-black/25 p-4 backdrop-blur-md sm:min-w-[265px]">
            <div className="flex items-center justify-between text-xs font-semibold text-amber-200">
              <span>Menuju {countdownTarget.label}</span>
              <button
                onClick={() =>
                  setData((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, kloter: prev.profile.kloter === 'kloter1' ? 'kloter2' : 'kloter1' }
                  }))
                }
                className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-bold hover:bg-white/25"
                title="Klik untuk ganti kloter"
              >
                Ganti Kloter ⇄
              </button>
            </div>
            {countdown.passed ? (
              <div className="mt-2 text-lg font-extrabold text-emerald-300">Waktunya Berangkat / Berlangsung!</div>
            ) : (
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-white/10 py-2">
                  <div className="text-2xl font-black">{countdown.days}</div>
                  <div className="text-[10px] uppercase text-slate-300">Hari</div>
                </div>
                <div className="rounded-xl bg-white/10 py-2">
                  <div className="text-2xl font-black">{countdown.hours}</div>
                  <div className="text-[10px] uppercase text-slate-300">Jam</div>
                </div>
                <div className="rounded-xl bg-white/10 py-2">
                  <div className="text-2xl font-black">{countdown.mins}</div>
                  <div className="text-[10px] uppercase text-slate-300">Menit</div>
                </div>
              </div>
            )}
            <div className="mt-2 text-[11px] text-slate-300">{countdownTarget.info}</div>
          </div>
        </div>

        {/* Pengingat Sikap Hati */}
        <div className="relative z-10 mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-300/25 bg-amber-500/15 px-4 py-3 text-xs leading-relaxed text-amber-50 sm:text-sm">
          <Flame className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span>
            <strong>Kompas Hati:</strong> Pelayanan ini adalah satu <em>persembahan diri</em>, bukan sekadar penunjukan atau pengaturan pelatihan.
          </span>
        </div>
      </div>

      {/* 4 Tombol Aksi Cepat (1-Klik langsung ke fitur terpenting) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          onClick={() => openHymnInPpt('s603', false)}
          className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md ${surface}`}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
            <Presentation className="h-5 w-5" />
          </div>
          <div className="mt-3">
            <div className={`text-sm font-extrabold ${textMain}`}>PPT Kidung</div>
            <div className={`text-xs ${textMuted}`}>S.603, Banner & 8 kidung siap tayang</div>
          </div>
        </button>

        <button
          onClick={() => {
            setFlowSubTab('timer');
            setActiveTab('flow');
          }}
          className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md ${surface}`}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Timer className="h-5 w-5" />
          </div>
          <div className="mt-3">
            <div className={`text-sm font-extrabold ${textMain}`}>Timer Group 45'</div>
            <div className={`text-xs ${textMuted}`}>10' • 15' • 10' • 10' otomatis</div>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('ftti')}
          className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md ${surface}`}
        >
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Users className="h-5 w-5" />
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
              {metrics.ministryPct}%
            </span>
          </div>
          <div className="mt-3">
            <div className={`text-sm font-extrabold ${textMain}`}>Progres FTTI</div>
            <div className={`text-xs ${textMuted}`}>Choir, GT, Corner, Kamera, Kesaksian</div>
          </div>
        </button>

        <button
          onClick={() => {
            setPrepSubTab('packing');
            setActiveTab('prep');
          }}
          className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-md ${surface}`}
        >
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
              <Backpack className="h-5 w-5" />
            </div>
            <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-xs font-extrabold text-rose-700 dark:text-rose-300">
              {metrics.packingPct}%
            </span>
          </div>
          <div className="mt-3">
            <div className={`text-sm font-extrabold ${textMain}`}>Cek Tas & Bus</div>
            <div className={`text-xs ${textMuted}`}>{metrics.packedCount}/{metrics.totalPack} barang siap bawa</div>
          </div>
        </button>
      </div>

      {/* Spotlight: Agenda Berikutnya */}
      {metrics.nextAgenda && (
        <div className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${surface}`}>
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Clock className="h-3.5 w-3.5" />
              {metrics.nextAgenda.status === 'active' ? 'Sedang Berlangsung' : 'Agenda Selanjutnya'} • {metrics.nextAgenda.time}
            </div>
            <h2 className={`text-lg font-extrabold ${textMain}`}>{metrics.nextAgenda.title}</h2>
            <p className={`text-xs leading-relaxed ${textMuted}`}>{metrics.nextAgenda.detail}</p>
          </div>
          <button
            onClick={() => {
              setSelectedDay(metrics.nextAgenda.day);
              setFlowSubTab('schedule');
              setActiveTab('flow');
            }}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            Lihat Jadwal Lengkap <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Grid Bawah: Profil Singkat & Beban Doa 5 Hari */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profil & Info Diri */}
        <div className={`rounded-2xl border p-5 lg:col-span-5 ${surface}`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className={`flex items-center gap-2 text-base font-extrabold ${textMain}`}>
              <Compass className="h-5 w-5 text-indigo-500" /> Kartu Identitas Peserta
            </h2>
            {hasV1Data && (
              <button
                onClick={migrateFromV1}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-500/25 dark:text-amber-300"
                title="Ambil progres checklist dari Versi 1"
              >
                <RefreshCw className="h-3 w-3" /> Tarik Data V1
              </button>
            )}
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className={`mb-1 block font-semibold ${textMuted}`}>Nama Lengkap</label>
              <input
                type="text"
                value={data.profile.name}
                onChange={(e) => setData((p) => ({ ...p, profile: { ...p.profile, name: e.target.value } }))}
                className={`w-full rounded-xl border px-3 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500 ${surfaceSoft} ${textMain}`}
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className={`mb-1 block font-semibold ${textMuted}`}>Tim Sport Hall</label>
                <select
                  value={data.profile.sportHallTeam}
                  onChange={(e) => setData((p) => ({ ...p, profile: { ...p.profile, sportHallTeam: e.target.value } }))}
                  className={`w-full rounded-xl border px-2.5 py-2 font-semibold outline-none ${surfaceSoft} ${textMain}`}
                >
                  {['Tim 1', 'Tim 2', 'Tim 3', 'Tim 4', 'Tim 5'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`mb-1 block font-semibold ${textMuted}`}>No. Kamar</label>
                <input
                  type="text"
                  placeholder="cth: 204"
                  value={data.profile.roomNumber}
                  onChange={(e) => setData((p) => ({ ...p, profile: { ...p.profile, roomNumber: e.target.value } }))}
                  className={`w-full rounded-xl border px-2.5 py-2 outline-none ${surfaceSoft} ${textMain}`}
                />
              </div>
              <div>
                <label className={`mb-1 block font-semibold ${textMuted}`}>No. Bus</label>
                <input
                  type="text"
                  placeholder="cth: Bus 3"
                  value={data.profile.busNumber}
                  onChange={(e) => setData((p) => ({ ...p, profile: { ...p.profile, busNumber: e.target.value } }))}
                  className={`w-full rounded-xl border px-2.5 py-2 outline-none ${surfaceSoft} ${textMain}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => setShowEmergencyModal(true)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-rose-700"
              >
                <Phone className="h-4 w-4" /> Kontak Darurat
              </button>
              <a
                href="https://bit.ly/BusSPPN26"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-sky-700"
              >
                <Bus className="h-4 w-4" /> Link Bus SPPN
              </a>
            </div>
          </div>
        </div>

        {/* Beban Doa 5 Hari di Bandung */}
        <div className={`rounded-2xl border p-5 lg:col-span-7 ${surface}`}>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className={`flex items-center gap-2 text-base font-extrabold ${textMain}`}>
                <Heart className="h-5 w-5 text-rose-500" /> Beban Doa 5 Hari di Bandung
              </h2>
              <p className={`text-xs ${textMuted}`}>Tandai setiap hari: Dipimpin oleh Roh & Iblis tidak ada tumpuan.</p>
            </div>
            <span className="rounded-full bg-rose-500/15 px-3 py-1 text-xs font-extrabold text-rose-600 dark:text-rose-300">
              {metrics.prayerPct}%
            </span>
          </div>

          <div className="space-y-2">
            {data.prayerDays.map((d) => (
              <div key={d.day} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${surfaceSoft}`}>
                <span className={`text-xs font-bold ${textMain}`}>{d.label}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      setData((prev) => ({
                        ...prev,
                        prayerDays: prev.prayerDays.map((x) => (x.day === d.day ? { ...x, ledBySpirit: !x.ledBySpirit } : x))
                      }))
                    }
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      d.ledBySpirit
                        ? 'bg-emerald-600 text-white'
                        : isDark
                        ? 'bg-slate-700 text-slate-300'
                        : 'bg-white text-slate-600 border border-stone-200'
                    }`}
                  >
                    {d.ledBySpirit ? <Check className="h-3 w-3" /> : <Circle className="h-3 w-3" />}
                    Dipimpin Roh
                  </button>
                  <button
                    onClick={() =>
                      setData((prev) => ({
                        ...prev,
                        prayerDays: prev.prayerDays.map((x) => (x.day === d.day ? { ...x, noFoothold: !x.noFoothold } : x))
                      }))
                    }
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      d.noFoothold
                        ? 'bg-emerald-600 text-white'
                        : isDark
                        ? 'bg-slate-700 text-slate-300'
                        : 'bg-white text-slate-600 border border-stone-200'
                    }`}
                  >
                    {d.noFoothold ? <Check className="h-3 w-3" /> : <Circle className="h-3 w-3" />}
                    Iblis Tanpa Tumpuan
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Tambah doa pribadi */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newPrayerText.trim()) return;
              setData((p) => ({
                ...p,
                customPrayers: [...p.customPrayers, { id: Date.now(), text: newPrayerText.trim(), prayed: false }]
              }));
              setNewPrayerText('');
            }}
            className="mt-3 flex gap-2"
          >
            <input
              type="text"
              value={newPrayerText}
              onChange={(e) => setNewPrayerText(e.target.value)}
              placeholder="Tambah beban doa pribadi atau nama pemuda..."
              className={`flex-1 rounded-xl border px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-rose-500 ${surfaceSoft} ${textMain}`}
            />
            <button type="submit" className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700">
              + Doa
            </button>
          </form>

          {data.customPrayers.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {data.customPrayers.map((p) => (
                <div key={p.id} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${surfaceSoft}`}>
                  <button
                    onClick={() =>
                      setData((prev) => ({
                        ...prev,
                        customPrayers: prev.customPrayers.map((x) => (x.id === p.id ? { ...x, prayed: !x.prayed } : x))
                      }))
                    }
                    className={p.prayed ? 'line-through opacity-55' : textMain}
                  >
                    {p.prayed ? '✓ ' : '• '}
                    {p.text}
                  </button>
                  <button
                    onClick={() =>
                      setData((prev) => ({
                        ...prev,
                        customPrayers: prev.customPrayers.filter((x) => x.id !== p.id)
                      }))
                    }
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pantauan Real-Time Aktivitas Tim */}
      <div className={`rounded-2xl border p-5 ${surface}`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className={`flex items-center gap-2 text-base font-extrabold ${textMain}`}>
              <Activity className="h-5 w-5 text-emerald-500" /> Pantauan Aktivitas Tim (Real-Time)
            </h2>
            <p className={`text-xs ${textMuted}`}>
              Status: {syncStatus === 'connected' ? `Terhubung Cloud (${syncConfig.roomCode})` : 'Mode Lokal Real-Time (Multi-Tab)'}
              {lastSyncTime ? ` • Terakhir sinkron: ${lastSyncTime}` : ''}
            </p>
          </div>
          <button
            onClick={() => setShowSyncModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/15 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-500/25 dark:text-indigo-300"
          >
            <Radio className="h-3.5 w-3.5" /> Pusat Database & Log
          </button>
        </div>
        <div className="space-y-2">
          {activityLog.slice(0, 4).map((log) => (
            <div key={log.id} className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${surfaceSoft}`}>
              <div>
                <span className={`font-extrabold ${textMain}`}>{log.user}</span>{' '}
                <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                  {log.roleLabel}
                </span>
                <div className={`mt-0.5 ${textMuted}`}>{log.action}</div>
              </div>
              <span className={`shrink-0 font-mono text-[10px] ${textMuted}`}>{log.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // --- B. JADWAL, TIMER 45' & KAMAR (SATU RUANG KERJA LAPANGAN) ---
  const renderFlow = () => {
    const currentPhase = GROUP_STUDY_PHASES[phaseIndex];
    const phasePct = Math.round(((currentPhase.durationSec - timeLeft) / currentPhase.durationSec) * 100);
    const secPerMember = Math.floor((10 * 60) / Math.max(1, teamMemberCount));
    const perMemberText = `${Math.floor(secPerMember / 60)}m ${secPerMember % 60}d`;

    const dayTabs = [
      { id: 'pra', label: 'Pra-SPPN', sub: '22–23 Des' },
      { id: '24', label: 'Kamis', sub: '24 Des' },
      { id: '25', label: 'Jumat', sub: '25 Des' },
      { id: '26', label: 'Sabtu', sub: '26 Des' }
    ];

    const categoryMeta = {
      sesi: { label: 'Sesi Berita', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
      ftti: { label: 'FTTI', cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300' },
      grouping: { label: 'Grouping', cls: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300' },
      kamar: { label: 'Kamar & Makan', cls: 'bg-purple-500/15 text-purple-700 dark:text-purple-300' },
      transport: { label: 'Transport', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
      general: { label: 'Umum', cls: 'bg-slate-500/15 text-slate-600 dark:text-slate-300' }
    };

    const filteredSchedule = data.schedule.filter(
      (s) => s.day === selectedDay && (scheduleFilter === 'all' || s.category === scheduleFilter)
    );

    const cycleScheduleStatus = (id) => {
      const order = ['todo', 'active', 'done'];
      setData((prev) => ({
        ...prev,
        schedule: prev.schedule.map((item) =>
          item.id === id ? { ...item, status: order[(order.indexOf(item.status) + 1) % order.length] } : item
        )
      }));
    };

    return (
      <div className="space-y-5">
        {/* Segmented Control Sub-Menu yang sangat jelas */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className={`text-xl font-black ${textMain}`}>Aktivitas Lapangan SPPN</h1>
            <p className={`text-xs ${textMuted}`}>Jadwal harian, Timer Group Belajar 45', dan pendampingan kamar.</p>
          </div>
          <div className={`inline-flex rounded-2xl border p-1 ${surface}`}>
            {[
              { id: 'schedule', lbl: 'Jadwal Harian' },
              { id: 'timer', lbl: 'Timer 45\'' },
              { id: 'room', lbl: 'Kamar & Pemuda' }
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setFlowSubTab(t.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  flowSubTab === t.id
                    ? 'bg-[#1C3B63] text-white shadow-sm dark:bg-indigo-600'
                    : textMuted
                }`}
              >
                {t.lbl}
              </button>
            ))}
          </div>
        </div>

        {/* SUB-TAB 1: JADWAL HARIAN */}
        {flowSubTab === 'schedule' && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-2">
              {dayTabs.map((t) => {
                const list = data.schedule.filter((s) => s.day === t.id);
                const done = list.filter((s) => s.status === 'done').length;
                const active = selectedDay === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setSelectedDay(t.id)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-indigo-500 bg-[#1C3B63] text-white shadow-md dark:bg-indigo-600'
                        : `${surface} hover:border-indigo-300`
                    }`}
                  >
                    <div className="text-xs font-extrabold sm:text-sm">{t.label}</div>
                    <div className={`text-[11px] ${active ? 'text-indigo-200' : textMuted}`}>{t.sub}</div>
                    <div className={`mt-1 text-[10px] font-bold ${active ? 'text-amber-300' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {done}/{list.length} selesai
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['all', 'sesi', 'ftti', 'grouping', 'kamar', 'transport'].map((f) => (
                <button
                  key={f}
                  onClick={() => setScheduleFilter(f)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    scheduleFilter === f
                      ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                      : `${surface} border ${textMuted}`
                  }`}
                >
                  {f === 'all' ? 'Semua' : categoryMeta[f].label}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {filteredSchedule.map((item) => {
                const meta = categoryMeta[item.category] || categoryMeta.general;
                const isDone = item.status === 'done';
                const isActive = item.status === 'active';
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-4 transition ${surface} ${isActive ? 'ring-2 ring-amber-500' : ''} ${
                      isDone ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => cycleScheduleStatus(item.id)}
                        className="mt-0.5 shrink-0 transition hover:scale-110"
                        title="Klik untuk ubah status: Belum → Berjalan → Selesai"
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                        ) : isActive ? (
                          <Clock className="h-6 w-6 animate-pulse text-amber-500" />
                        ) : (
                          <Circle className="h-6 w-6 text-slate-400" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-slate-900/10 px-2 py-0.5 font-mono text-xs font-extrabold dark:bg-white/10">
                            {item.time}
                          </span>
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.cls}`}>{meta.label}</span>
                          {isActive && (
                            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-black text-white">
                              BERJALAN
                            </span>
                          )}
                        </div>

                        <h3 className={`mt-1.5 text-sm font-extrabold sm:text-base ${textMain} ${isDone ? 'line-through' : ''}`}>
                          {item.title}
                        </h3>
                        <p className={`mt-0.5 text-xs leading-relaxed ${textMuted}`}>{item.detail}</p>

                        {/* Pintasan Pintar Langsung ke Berita / PPT Kidung / Timer */}
                        <div className="mt-3 flex flex-wrap gap-2">
                          {item.linkedBerita && (
                            <button
                              onClick={() => {
                                setSelectedBeritaId(item.linkedBerita);
                                setPptSubTab('berita');
                                setActiveTab('ppt');
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                            >
                              <BookOpen className="h-3.5 w-3.5" /> Berita {item.linkedBerita}
                            </button>
                          )}
                          {item.linkedHymns?.map((hid) => {
                            const h = data.hymnsPpt.find((x) => x.id === hid);
                            if (!h) return null;
                            return (
                              <button
                                key={hid}
                                onClick={() => openHymnInPpt(hid, false)}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-500/25 dark:text-indigo-300"
                              >
                                <Presentation className="h-3.5 w-3.5" /> PPT {h.code}
                              </button>
                            );
                          })}
                          {item.category === 'grouping' && (
                            <button
                              onClick={() => setFlowSubTab('timer')}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-800 hover:bg-amber-500/25 dark:text-amber-300"
                            >
                              <Timer className="h-3.5 w-3.5" /> Jalankan Timer 45'
                            </button>
                          )}
                          <button
                            onClick={() => setEditingNoteId(editingNoteId === item.id ? null : item.id)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${surfaceSoft} ${textMuted}`}
                          >
                            <MessageSquare className="h-3.5 w-3.5" /> {item.note ? 'Catatan ✓' : '+ Catatan'}
                          </button>
                        </div>

                        {editingNoteId === item.id && (
                          <textarea
                            rows={2}
                            value={item.note}
                            onChange={(e) =>
                              setData((prev) => ({
                                ...prev,
                                schedule: prev.schedule.map((s) => (s.id === item.id ? { ...s, note: e.target.value } : s))
                              }))
                            }
                            placeholder="Catatan pengingat untuk sesi ini..."
                            className={`mt-2.5 w-full rounded-xl border p-2.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500 ${surfaceSoft} ${textMain}`}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SUB-TAB 2: SMART TIMER GROUP BELAJAR 45 MENIT */}
        {flowSubTab === 'timer' && (
          <div className={`overflow-hidden rounded-3xl border shadow-sm ${surface}`}>
            <div className={`bg-gradient-to-br p-6 text-white ${currentPhase.accent}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                  {currentPhase.title} ({currentPhase.minutes} Menit)
                </span>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-black/25 px-3 py-1 text-xs font-bold">
                    {data.profile.sportHallTeam} (Sport Hall 1–5)
                  </span>
                  <button
                    onClick={() => setSoundEnabled(!soundEnabled)}
                    className="rounded-full bg-white/20 p-2 hover:bg-white/30"
                    title="Bunyi bel ganti fase"
                  >
                    {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="my-7 text-center">
                <div className="font-mono text-6xl font-black tracking-tight sm:text-7xl">{formatTimer(timeLeft)}</div>
                <p className="mx-auto mt-3 max-w-xl text-sm text-white/90">{currentPhase.desc}</p>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/25">
                <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${phasePct}%` }} />
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => {
                    if (phaseIndex > 0) {
                      setTimerRunning(false);
                      setPhaseIndex(phaseIndex - 1);
                      setTimeLeft(GROUP_STUDY_PHASES[phaseIndex - 1].durationSec);
                    }
                  }}
                  disabled={phaseIndex === 0}
                  className="rounded-2xl bg-white/20 p-3 disabled:opacity-40"
                >
                  <SkipBack className="h-5 w-5" />
                </button>
                <button
                  onClick={() => setTimerRunning(!timerRunning)}
                  className="inline-flex min-w-[155px] items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-black text-slate-900 shadow-lg transition hover:scale-105"
                >
                  {timerRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                  {timerRunning ? 'Jeda Timer' : 'Mulai Timer'}
                </button>
                <button
                  onClick={() => {
                    if (phaseIndex < GROUP_STUDY_PHASES.length - 1) {
                      setTimerRunning(false);
                      setPhaseIndex(phaseIndex + 1);
                      setTimeLeft(GROUP_STUDY_PHASES[phaseIndex + 1].durationSec);
                    }
                  }}
                  disabled={phaseIndex === GROUP_STUDY_PHASES.length - 1}
                  className="rounded-2xl bg-white/20 p-3 disabled:opacity-40"
                >
                  <SkipForward className="h-5 w-5" />
                </button>
                <button
                  onClick={() => {
                    setTimerRunning(false);
                    setPhaseIndex(0);
                    setTimeLeft(GROUP_STUDY_PHASES[0].durationSec);
                  }}
                  className="rounded-2xl bg-black/25 p-3 hover:bg-black/40"
                  title="Reset 45 Menit"
                >
                  <RotateCcw className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {GROUP_STUDY_PHASES.map((p, idx) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setTimerRunning(false);
                      setPhaseIndex(idx);
                      setTimeLeft(p.durationSec);
                    }}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      idx === phaseIndex ? 'border-indigo-500 ring-2 ring-indigo-500/25' : surfaceSoft
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${p.pill}`}>{p.minutes} MENIT</span>
                      {idx < phaseIndex && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                    </div>
                    <div className={`mt-1.5 text-xs font-extrabold ${textMain}`}>{p.title}</div>
                  </button>
                ))}
              </div>

              {/* Kalkulator Pembagian Waktu Anggota */}
              <div className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${surfaceSoft}`}>
                <div className="text-xs">
                  <div className={`font-extrabold ${textMain}`}>Kalkulator Waktu Bicara Fase 3 (10 Menit Outline)</div>
                  <div className={textMuted}>Bagi adil waktu membicarakan outline sesuai jumlah anggota kelompok.</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setTeamMemberCount((c) => Math.max(2, c - 1))}
                      className="h-8 w-8 rounded-lg bg-amber-500/20 font-black text-amber-700 dark:text-amber-300"
                    >
                      −
                    </button>
                    <span className={`min-w-[70px] text-center text-xs font-extrabold ${textMain}`}>{teamMemberCount} Orang</span>
                    <button
                      onClick={() => setTeamMemberCount((c) => Math.min(15, c + 1))}
                      className="h-8 w-8 rounded-lg bg-amber-500/20 font-black text-amber-700 dark:text-amber-300"
                    >
                      +
                    </button>
                  </div>
                  <span className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-black text-white">
                    ± {perMemberText} / org
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 3: KAMAR, PENUNTUTAN & PENDAMPINGAN PEMUDA */}
        {flowSubTab === 'room' && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className={`rounded-2xl border p-5 ${surface}`}>
              <h2 className={`text-base font-extrabold ${textMain}`}>Checklist Kamar & Makan</h2>
              <p className={`mt-1 text-xs ${textMuted}`}>
                Fokus: Doa malam, pendampingan makan (peka pemuda/semester akhir), dan Penuntutan 21.30–22.30.
              </p>
              <div className="mt-4 space-y-3">
                {[
                  { key: 'day24', title: 'Kamis, 24 Desember (Malam 1)' },
                  { key: 'day25', title: 'Jumat, 25 Desember (Malam 2)' }
                ].map((d) => (
                  <div key={d.key} className={`rounded-2xl border p-4 ${surfaceSoft}`}>
                    <div className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {d.title}
                    </div>
                    <div className="space-y-2.5">
                      {[
                        { field: 'pendampinganMakan', label: 'Pendampingan saat makan (peka terhadap pemuda / semester akhir)' },
                        { field: 'penuntutan', label: '21.30–22.30 Penuntutan (Sharing pengalaman & sukacita pelatihan)' },
                        { field: 'doaMalam', label: 'Doa Malam Kamar bersama' }
                      ].map((it) => {
                        const checked = data.roomCare[d.key][it.field];
                        return (
                          <button
                            key={it.field}
                            onClick={() =>
                              setData((prev) => ({
                                ...prev,
                                roomCare: {
                                  ...prev.roomCare,
                                  [d.key]: { ...prev.roomCare[d.key], [it.field]: !checked }
                                }
                              }))
                            }
                            className="flex w-full items-start gap-2.5 text-left text-xs"
                          >
                            {checked ? (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                            ) : (
                              <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                            )}
                            <span className={checked ? 'line-through opacity-55' : textMain}>{it.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`rounded-2xl border p-5 ${surface}`}>
              <h2 className={`text-base font-extrabold ${textMain}`}>Catatan Pendampingan Pemuda</h2>
              <p className={`mt-1 text-xs ${textMuted}`}>Catat nama pemuda / mahasiswa semester akhir yang Anda temui untuk tindak lanjut & doa.</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newShepherdName.trim()) return;
                  setData((prev) => ({
                    ...prev,
                    roomCare: {
                      ...prev.roomCare,
                      shepherdingLogs: [
                        { id: Date.now(), name: newShepherdName.trim(), info: newShepherdInfo.trim() || 'Pemuda / Semester Akhir' },
                        ...prev.roomCare.shepherdingLogs
                      ]
                    }
                  }));
                  setNewShepherdName('');
                  setNewShepherdInfo('');
                  logTeamAction(`Menambah log pendampingan pemuda: ${newShepherdName.trim()}`);
                  showToast('Kontak pendampingan disimpan & dibagikan ke tim.');
                }}
                className="mt-4 space-y-2"
              >
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={newShepherdName}
                    onChange={(e) => setNewShepherdName(e.target.value)}
                    placeholder="Nama pemuda..."
                    className={`rounded-xl border px-3 py-2 text-xs outline-none ${surfaceSoft} ${textMain}`}
                  />
                  <input
                    type="text"
                    value={newShepherdInfo}
                    onChange={(e) => setNewShepherdInfo(e.target.value)}
                    placeholder="Lokalitas / Sem. Akhir / Beban..."
                    className={`rounded-xl border px-3 py-2 text-xs outline-none ${surfaceSoft} ${textMain}`}
                  />
                </div>
                <button type="submit" className="w-full rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-700">
                  + Tambah ke Log Pendampingan
                </button>
              </form>

              <div className="mt-4 max-h-60 space-y-2 overflow-y-auto">
                {data.roomCare.shepherdingLogs.length === 0 ? (
                  <div className={`rounded-xl border border-dashed p-6 text-center text-xs ${textMuted}`}>
                    Belum ada catatan pemuda. Catat saat makan bersama atau di FTT Corner!
                  </div>
                ) : (
                  data.roomCare.shepherdingLogs.map((l) => (
                    <div key={l.id} className={`flex items-center justify-between rounded-xl border p-3 ${surfaceSoft}`}>
                      <div>
                        <div className={`text-xs font-bold ${textMain}`}>{l.name}</div>
                        <div className={`text-[11px] ${textMuted}`}>{l.info}</div>
                      </div>
                      <button
                        onClick={() =>
                          setData((prev) => ({
                            ...prev,
                            roomCare: {
                              ...prev.roomCare,
                              shepherdingLogs: prev.roomCare.shepherdingLogs.filter((x) => x.id !== l.id)
                            }
                          }))
                        }
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // --- C. TIM FTTI (PELAYANAN + PIKET CORNER + LAPORAN WHATSAPP) ---
  const renderFtti = () => {
    const cornerMeta = {
      belum: { lbl: 'Belum', cls: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300' },
      draft: { lbl: 'Proses', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' },
      review: { lbl: 'Review', cls: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300' },
      ready: { lbl: 'Siap ✓', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' }
    };

    const guardEdit = (sectionKey, roleNameHint) => {
      if (!canEditSection(sectionKey)) {
        showToast(`Mode Pantau: Hanya peran ${roleNameHint} atau Koordinator yang dapat mengubah bagian ini.`);
        return false;
      }
      return true;
    };

    const renderAccessBadge = (sectionKey) =>
      canEditSection(sectionKey) ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="h-3 w-3" /> Edit Aktif
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/15 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-400">
          <Lock className="h-3 w-3" /> Mode Pantau
        </span>
      );

    const toggleTask = (sec, id, labelRole) => {
      if (!guardEdit(sec, labelRole)) return;
      const target = data.ministry[sec].tasks.find((t) => t.id === id);
      setData((prev) => ({
        ...prev,
        ministry: {
          ...prev.ministry,
          [sec]: {
            ...prev.ministry[sec],
            tasks: prev.ministry[sec].tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
          }
        }
      }));
      if (target) {
        logTeamAction(`${!target.done ? 'Menyelesaikan' : 'Membuka kembali'} tugas ${labelRole}: "${target.text}"`);
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className={`text-xl font-black ${textMain}`}>Pusat Pelayanan FTTI (Terpusat Live)</h1>
            <p className={`text-xs ${textMuted}`}>
              Anda login sebagai <strong>{currentRoleObj.label}</strong> • Progres Total FTTI: {metrics.ministryPct}%
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowSyncModal(true)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold ${surface} ${textMain}`}
            >
              <Activity className="h-4 w-4 text-indigo-500" /> Log Live
            </button>
            <button
              onClick={() => setShowReportModal(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              <Share2 className="h-4 w-4" /> Laporan Progres WA
            </button>
          </div>
        </div>

        {/* Koordinator & Musik Choir */}
        <div className="grid gap-5 lg:grid-cols-2">
          <div className={`rounded-2xl border p-5 ${surface}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-indigo-700 dark:text-indigo-300">
                Koordinator
              </span>
              {renderAccessBadge('coordinator')}
            </div>
            <h2 className={`mt-1 text-lg font-extrabold ${textMain}`}>{data.ministry.coordinator.pic}</h2>
            <div className="mt-3 space-y-2">
              {data.ministry.coordinator.tasks.map((t) => (
                <button
                  key={t.id}
                  onClick={() => toggleTask('coordinator', t.id, 'Koordinator')}
                  className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left text-xs ${surfaceSoft}`}
                >
                  {t.done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />}
                  <span className={t.done ? 'line-through opacity-55' : textMain}>{t.text}</span>
                </button>
              ))}
            </div>
            {canEditSection('coordinator') && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCoordTask.trim()) return;
                  setData((prev) => ({
                    ...prev,
                    ministry: {
                      ...prev.ministry,
                      coordinator: {
                        ...prev.ministry.coordinator,
                        tasks: [...prev.ministry.coordinator.tasks, { id: `c-${Date.now()}`, text: newCoordTask.trim(), done: false }]
                      }
                    }
                  }));
                  logTeamAction(`Menambah tugas Koordinator: "${newCoordTask.trim()}"`);
                  setNewCoordTask('');
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  type="text"
                  value={newCoordTask}
                  onChange={(e) => setNewCoordTask(e.target.value)}
                  placeholder="Tambah tugas koordinator..."
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs outline-none ${surfaceSoft} ${textMain}`}
                />
                <button type="submit" className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white">+</button>
              </form>
            )}
          </div>

          <div className={`rounded-2xl border p-5 ${surface}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-700 dark:text-emerald-300">
                    Musik & Choir
                  </span>
                  {renderAccessBadge('musicChoir')}
                </div>
                <h2 className={`mt-1 text-lg font-extrabold ${textMain}`}>{data.ministry.musicChoir.pics}</h2>
                <p className={`text-xs ${textMuted}`}>Koordinasi: {data.ministry.musicChoir.coordination}</p>
              </div>
              <Music className="h-5 w-5 text-emerald-500" />
            </div>

            <div className="mt-3 space-y-2">
              {data.ministry.musicChoir.songs.map((s) => (
                <div key={s.id} className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${surfaceSoft}`}>
                  <div>
                    <div className={`text-xs font-extrabold ${textMain}`}>{s.title}</div>
                    <button
                      onClick={() => openHymnInPpt(s.hymnId || 's603', false)}
                      className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      <Presentation className="h-3 w-3" /> Buka PPT & Latihan Hafalan
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      if (!guardEdit('musicChoir', 'Musik & Choir')) return;
                      const order = ['belum', 'proses', 'hafal'];
                      const nextSt = order[(order.indexOf(s.status) + 1) % order.length];
                      setData((prev) => ({
                        ...prev,
                        ministry: {
                          ...prev.ministry,
                          musicChoir: {
                            ...prev.ministry.musicChoir,
                            songs: prev.ministry.musicChoir.songs.map((x) => (x.id === s.id ? { ...x, status: nextSt } : x))
                          }
                        }
                      }));
                      logTeamAction(`Status hafalan "${s.title}" diubah menjadi ${nextSt.toUpperCase()}`);
                    }}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      s.status === 'hafal'
                        ? 'bg-emerald-600 text-white'
                        : s.status === 'proses'
                        ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {s.status === 'hafal' ? 'Hafal ✓' : s.status === 'proses' ? 'Menghafal' : 'Belum'}
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-1.5">
              {data.ministry.musicChoir.tasks.map((t) => (
                <button key={t.id} onClick={() => toggleTask('musicChoir', t.id, 'Musik & Choir')} className="flex w-full items-start gap-2 text-left text-xs">
                  {t.done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />}
                  <span className={t.done ? 'line-through opacity-55' : textMain}>{t.text}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* FTT Corner & Jadwal Piket Booth */}
        <div className="grid gap-5 lg:grid-cols-2">
          <div className={`rounded-2xl border p-5 ${surface}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-800 dark:text-amber-300">
                FTT Corner (5 Materi Wajib)
              </span>
              {renderAccessBadge('fttCorner')}
            </div>
            <h2 className={`mt-1 text-base font-extrabold ${textMain}`}>Status Materi Booth</h2>
            <div className="mt-3 space-y-2">
              {data.ministry.fttCorner.map((c) => {
                const st = cornerMeta[c.status] || cornerMeta.belum;
                return (
                  <div key={c.id} className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${surfaceSoft}`}>
                    <div className="min-w-0 flex-1">
                      <div className={`text-xs font-extrabold ${textMain}`}>{c.item}</div>
                      <input
                        type="text"
                        disabled={!canEditSection('fttCorner')}
                        value={c.note}
                        onChange={(e) =>
                          setData((prev) => ({
                            ...prev,
                            ministry: {
                              ...prev.ministry,
                              fttCorner: prev.ministry.fttCorner.map((x) => (x.id === c.id ? { ...x, note: e.target.value } : x))
                            }
                          }))
                        }
                        onBlur={() => canEditSection('fttCorner') && logTeamAction(`Memperbarui catatan FTT Corner: ${c.item}`)}
                        className={`w-full bg-transparent text-[11px] outline-none disabled:opacity-75 ${textMuted}`}
                      />
                    </div>
                    <button
                      onClick={() => {
                        if (!guardEdit('fttCorner', 'FTT Corner')) return;
                        const order = ['belum', 'draft', 'review', 'ready'];
                        const nextSt = order[(order.indexOf(c.status) + 1) % order.length];
                        setData((prev) => ({
                          ...prev,
                          ministry: {
                            ...prev.ministry,
                            fttCorner: prev.ministry.fttCorner.map((x) => (x.id === c.id ? { ...x, status: nextSt } : x))
                          }
                        }));
                        logTeamAction(`FTT Corner "${c.item}" → ${cornerMeta[nextSt].lbl}`);
                      }}
                      className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${st.cls}`}
                    >
                      {st.lbl}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Jadwal Piket Jaga Booth FTT Corner */}
          <div className={`rounded-2xl border p-5 ${surface}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-sky-700 dark:text-sky-300">
                Jadwal Piket Booth
              </span>
              {renderAccessBadge('cornerRoster')}
            </div>
            <h2 className={`mt-1 text-base font-extrabold ${textMain}`}>Piket Jaga Booth FTT Corner</h2>
            <p className={`text-xs ${textMuted}`}>Isi nama pelayan yang bertugas jaga booth di tiap jam istirahat.</p>
            <div className="mt-3 space-y-2">
              {data.ministry.cornerRoster.map((r) => (
                <div key={r.id} className={`rounded-xl border p-2.5 ${surfaceSoft}`}>
                  <div className={`text-[11px] font-bold ${textMuted}`}>{r.slot}</div>
                  <input
                    type="text"
                    disabled={!canEditSection('cornerRoster')}
                    value={r.pic}
                    onChange={(e) =>
                      setData((prev) => ({
                        ...prev,
                        ministry: {
                          ...prev.ministry,
                          cornerRoster: prev.ministry.cornerRoster.map((x) => (x.id === r.id ? { ...x, pic: e.target.value } : x))
                        }
                      }))
                    }
                    onBlur={() => canEditSection('cornerRoster') && r.pic.trim() && logTeamAction(`Update piket booth (${r.slot}): ${r.pic}`)}
                    placeholder="Isi nama petugas piket (mis. Sdra. A & Sdri. B)..."
                    className={`mt-1 w-full bg-transparent text-xs font-bold outline-none disabled:opacity-75 ${textMain}`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* GT, Kesaksian, Kamera */}
        <div className="grid gap-5 lg:grid-cols-3">
          {/* GT */}
          <div className={`rounded-2xl border p-5 ${surface}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-purple-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-purple-700 dark:text-purple-300">
                GT (1 + 7 Sdra/i)
              </span>
              {renderAccessBadge('gt')}
            </div>
            <h2 className={`mt-1 text-base font-extrabold ${textMain}`}>{data.ministry.gt.leader}</h2>
            <p className={`text-xs ${textMuted}`}>Koordinasi: {data.ministry.gt.coordination}</p>
            <div className="mt-3 space-y-1.5">
              {data.ministry.gt.members.map((m, idx) => (
                <div key={m.id} className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 ${surfaceSoft}`}>
                  <button
                    onClick={() => {
                      if (!guardEdit('gt', 'Tim GT')) return;
                      setData((prev) => ({
                        ...prev,
                        ministry: {
                          ...prev.ministry,
                          gt: {
                            ...prev.ministry.gt,
                            members: prev.ministry.gt.members.map((x) => (x.id === m.id ? { ...x, ready: !x.ready } : x))
                          }
                        }
                      }));
                      logTeamAction(`Anggota GT "${m.name}" ditandai ${!m.ready ? 'SIAP' : 'BELUM'}`);
                    }}
                  >
                    {m.ready ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Circle className="h-4 w-4 text-slate-400" />}
                  </button>
                  <span className={`text-[11px] font-bold ${textMuted}`}>{idx + 1}.</span>
                  <input
                    type="text"
                    disabled={!canEditSection('gt')}
                    value={m.name}
                    onChange={(e) =>
                      setData((prev) => ({
                        ...prev,
                        ministry: {
                          ...prev.ministry,
                          gt: {
                            ...prev.ministry.gt,
                            members: prev.ministry.gt.members.map((x) => (x.id === m.id ? { ...x, name: e.target.value } : x))
                          }
                        }
                      }))
                    }
                    onBlur={() => canEditSection('gt') && logTeamAction(`Memperbarui nama anggota GT #${idx + 1}: ${m.name}`)}
                    className={`w-full bg-transparent text-xs outline-none disabled:opacity-75 ${textMain}`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Kesaksian */}
          <div className={`rounded-2xl border p-5 ${surface}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-rose-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-rose-700 dark:text-rose-300">
                Kesaksian (1 Sdra & 2 Sdri)
              </span>
              {renderAccessBadge('testimonies')}
            </div>
            <h2 className={`mt-1 text-base font-extrabold ${textMain}`}>Slot Kesaksian Sesi FTTI</h2>
            <div className="mt-3 space-y-2.5">
              {data.ministry.testimonies.map((t) => (
                <div key={t.id} className={`rounded-xl border p-3 ${surfaceSoft}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">{t.gender}</span>
                    <button
                      onClick={() => {
                        if (!guardEdit('testimonies', 'Tim Kesaksian')) return;
                        const nextSt = t.status === 'ready' ? 'draft' : 'ready';
                        setData((prev) => ({
                          ...prev,
                          ministry: {
                            ...prev.ministry,
                            testimonies: prev.ministry.testimonies.map((x) => (x.id === t.id ? { ...x, status: nextSt } : x))
                          }
                        }));
                        logTeamAction(`Kesaksian ${t.gender} (${t.name || 'belum bernama'}) → ${nextSt === 'ready' ? 'SIAP' : 'PERSIAPAN'}`);
                      }}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        t.status === 'ready' ? 'bg-emerald-600 text-white' : 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {t.status === 'ready' ? 'Siap ✓' : 'Persiapan'}
                    </button>
                  </div>
                  <input
                    type="text"
                    disabled={!canEditSection('testimonies')}
                    placeholder="Isi nama pembicara..."
                    value={t.name}
                    onChange={(e) =>
                      setData((prev) => ({
                        ...prev,
                        ministry: {
                          ...prev.ministry,
                          testimonies: prev.ministry.testimonies.map((x) => (x.id === t.id ? { ...x, name: e.target.value } : x))
                        }
                      }))
                    }
                    onBlur={() => canEditSection('testimonies') && t.name.trim() && logTeamAction(`Pembicara kesaksian ${t.gender}: ${t.name}`)}
                    className={`mt-1.5 w-full rounded-lg border px-2.5 py-1.5 text-xs font-bold outline-none disabled:opacity-75 ${surface} ${textMain}`}
                  />
                  <input
                    type="text"
                    disabled={!canEditSection('testimonies')}
                    value={t.topic}
                    onChange={(e) =>
                      setData((prev) => ({
                        ...prev,
                        ministry: {
                          ...prev.ministry,
                          testimonies: prev.ministry.testimonies.map((x) => (x.id === t.id ? { ...x, topic: e.target.value } : x))
                        }
                      }))
                    }
                    className={`mt-1 w-full bg-transparent text-[11px] outline-none disabled:opacity-75 ${textMuted}`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Kamera */}
          <div className={`rounded-2xl border p-5 ${surface}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-sky-700 dark:text-sky-300">
                    Kamera & Dokumentasi
                  </span>
                  {renderAccessBadge('camera')}
                </div>
                <h2 className={`mt-1 text-base font-extrabold ${textMain}`}>{data.ministry.camera.pics}</h2>
              </div>
              <Camera className="h-5 w-5 text-sky-500" />
            </div>
            <div className="mt-3 space-y-2">
              {data.ministry.camera.tasks.map((t) => (
                <button
                  key={t.id}
                  onClick={() => toggleTask('camera', t.id, 'Kamera & Dokumentasi')}
                  className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left text-xs ${surfaceSoft}`}
                >
                  {t.done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />}
                  <span className={t.done ? 'line-through opacity-55' : textMain}>{t.text}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
              <strong>Seragam FTTI:</strong> Jas Lengkap + Dasi Kotak + Botol Minum + Kaos Kaki &gt; 3 pasang.
            </div>
          </div>
        </div>
      </div>
    );
  };

  // --- D. PPT KIDUNG INTERAKTIF & HANDOUT 5 BERITA ---
  const renderPptAndBerita = () => {
    const theme = PPT_THEMES[pptTheme] || PPT_THEMES.navy;
    const activeSlideData = slideIndex === 0 ? null : activeHymn.slides[slideIndex - 1];
    const fontClasses = {
      1: 'text-base sm:text-xl leading-relaxed',
      2: 'text-xl sm:text-3xl leading-relaxed',
      3: 'text-2xl sm:text-4xl leading-snug'
    }[pptFontScale];

    const filteredHymns = data.hymnsPpt.filter((h) => {
      if (hymnFilter === 'ftti') return h.category === 'Wajib FTTI' || h.category === 'Banner Song';
      if (hymnFilter === 'sesi') return h.category.startsWith('Berita');
      return true;
    });

    const activeBerita = BERITA_DATA.find((b) => b.id === selectedBeritaId) || BERITA_DATA[0];

    // Fungsi menyamarkan separuh teks untuk Mode Latihan Hafalan
    const renderMemorizeText = (rawText) => {
      if (!memorizeMode || revealedSlide) return rawText;
      return rawText
        .split('\n')
        .map((line) => {
          const words = line.split(' ');
          return words.map((w, idx) => (idx % 2 === 1 ? '_____' : w)).join(' ');
        })
        .join('\n');
    };

    const handleTouchStart = (e) => {
      touchStartX.current = e.touches[0].clientX;
    };
    const handleTouchEnd = (e) => {
      if (touchStartX.current === null) return;
      const diff = touchStartX.current - e.changedTouches[0].clientX;
      if (diff > 45) goNextSlide();
      else if (diff < -45) goPrevSlide();
      touchStartX.current = null;
    };

    const renderSlideStage = (fullscreenMode) => (
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`relative flex flex-col justify-between overflow-hidden select-none transition-all ${theme.bg} ${
          fullscreenMode ? 'fixed inset-0 z-50 h-screen w-screen p-6 sm:p-12' : 'min-h-[340px] rounded-3xl border border-slate-700/30 p-6 shadow-xl sm:min-h-[420px] sm:p-10'
        }`}
      >
        {/* Top Bar Stage */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${theme.badge}`}>
            <Music className="h-3.5 w-3.5" />
            {activeHymn.code} • {activeHymn.keySig}
            {activeSlideData ? ` • ${activeSlideData.label}` : ' • JUDUL'}
          </span>

          <div className="flex items-center gap-1.5">
            {activeSlideData?.highlight && (
              <span className="rounded-full bg-amber-500 px-2.5 py-1 text-[10px] font-black uppercase text-slate-950">
                ★ Wajib / Koor
              </span>
            )}
            <button
              onClick={() => {
                setMemorizeMode((m) => !m);
                setRevealedSlide(false);
              }}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold backdrop-blur-sm transition ${
                memorizeMode ? 'bg-amber-400 text-slate-950' : 'bg-white/15 text-white hover:bg-white/25'
              }`}
              title="Samarkan sebagian kata untuk latihan hafalan"
            >
              {memorizeMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{memorizeMode ? 'Latihan Aktif' : 'Latih Hafal'}</span>
            </button>
            <button
              onClick={() => setIsFullscreenPpt(!fullscreenMode)}
              className="rounded-xl bg-white/15 p-2 text-white backdrop-blur-sm hover:bg-white/25"
              title={fullscreenMode ? 'Keluar Layar Penuh (Esc)' : 'Presentasi Layar Penuh'}
            >
              {fullscreenMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Konten Slide Tengah */}
        <div
          onClick={() => memorizeMode && setRevealedSlide((r) => !r)}
          className="my-auto flex flex-col items-center justify-center py-6 text-center"
        >
          {slideIndex === 0 ? (
            <div className="max-w-3xl space-y-3">
              <div className={`text-xs font-extrabold uppercase tracking-[0.2em] ${theme.sub}`}>
                SPPN 2026 • SAKSI-SAKSI KRISTUS YANG SETIA
              </div>
              <h2 className={`text-3xl font-black tracking-tight sm:text-5xl ${theme.text}`}>
                {activeHymn.code} — {activeHymn.title}
              </h2>
              <p className={`text-sm sm:text-lg opacity-85 ${theme.text}`}>{activeHymn.note}</p>
              <div className={`pt-2 text-xs opacity-70 ${theme.text}`}>
                Geser layar atau tekan panah → untuk masuk ke Bait 1
              </div>
            </div>
          ) : (
            <div className="max-w-4xl space-y-3">
              <pre className={`whitespace-pre-wrap font-sans font-bold tracking-tight ${fontClasses} ${theme.text}`}>
                {renderMemorizeText(activeSlideData.text)}
              </pre>
              {memorizeMode && (
                <div className={`text-xs font-semibold ${theme.sub}`}>
                  {revealedSlide ? 'Ketuk teks lagi untuk menyamarkan' : 'Ketuk lirik untuk mengintip jawaban'}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Navigation Stage */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className={`text-xs font-bold opacity-80 ${theme.text}`}>
            Slide {slideIndex + 1} / {totalSlidesInHymn}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={goPrevSlide}
              disabled={slideIndex === 0}
              className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/25 disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <button
              onClick={goNextSlide}
              disabled={slideIndex === totalSlidesInHymn - 1}
              className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 shadow-sm transition hover:bg-amber-300 disabled:opacity-35"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );

    return (
      <div className="space-y-5">
        {isFullscreenPpt && renderSlideStage(true)}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className={`text-xl font-black ${textMain}`}>PPT Kidung & Handout 5 Berita</h1>
            <p className={`text-xs ${textMuted}`}>Presentasi kidung siap proyektor + outline berita interaktif.</p>
          </div>
          <div className={`inline-flex rounded-2xl border p-1 ${surface}`}>
            <button
              onClick={() => setPptSubTab('presenter')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                pptSubTab === 'presenter' ? 'bg-[#1C3B63] text-white dark:bg-indigo-600' : textMuted
              }`}
            >
              <Presentation className="h-3.5 w-3.5" /> PPT Kidung ({data.hymnsPpt.length})
            </button>
            <button
              onClick={() => setPptSubTab('berita')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                pptSubTab === 'berita' ? 'bg-[#1C3B63] text-white dark:bg-indigo-600' : textMuted
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" /> 5 Berita & Catatan
            </button>
          </div>
        </div>

        {/* SUB-TAB 1: PPT KIDUNG PRESENTER */}
        {pptSubTab === 'presenter' ? (
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Daftar Kidung (Sidebar Kiri) */}
            <div className={`rounded-2xl border p-4 lg:col-span-4 ${surface}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-extrabold uppercase tracking-wider ${textMuted}`}>Daftar Deck Kidung</span>
                <button
                  onClick={() => openEditHymnModal(null)}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3 w-3" /> Kidung Baru
                </button>
              </div>

              <div className="mt-2.5 flex gap-1">
                {[
                  { id: 'all', lbl: 'Semua' },
                  { id: 'ftti', lbl: 'Wajib FTTI & Banner' },
                  { id: 'sesi', lbl: 'Sesi 1–5' }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setHymnFilter(f.id)}
                    className={`flex-1 rounded-lg py-1 text-[11px] font-bold ${
                      hymnFilter === f.id ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950' : `${surfaceSoft} ${textMuted}`
                    }`}
                  >
                    {f.lbl}
                  </button>
                ))}
              </div>

              <div className="mt-3 max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
                {filteredHymns.map((h) => {
                  const selected = h.id === activeHymn.id;
                  return (
                    <button
                      key={h.id}
                      onClick={() => {
                        setSelectedHymnId(h.id);
                        setSlideIndex(0);
                        setRevealedSlide(false);
                      }}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        selected
                          ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                          : `${surfaceSoft} hover:border-indigo-300`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className={`text-[10px] font-black uppercase ${selected ? 'text-amber-300' : 'text-indigo-600 dark:text-indigo-400'}`}>
                          {h.code} • {h.keySig}
                        </span>
                        <span className={`text-[10px] ${selected ? 'text-indigo-100' : textMuted}`}>
                          {h.slides.length + 1} slide
                        </span>
                      </div>
                      <div className={`mt-0.5 text-xs font-extrabold ${selected ? 'text-white' : textMain}`}>{h.title}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Area Slide Proyektor & Kontrol (Kanan) */}
            <div className="space-y-4 lg:col-span-8">
              {/* Toolbar PPT */}
              <div className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 ${surface}`}>
                <div className="flex flex-wrap items-center gap-1.5">
                  {Object.entries(PPT_THEMES).map(([key, t]) => (
                    <button
                      key={key}
                      onClick={() => setPptTheme(key)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        pptTheme === key ? 'bg-indigo-600 text-white' : `${surfaceSoft} ${textMuted}`
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                  <div className="ml-1 flex items-center gap-1">
                    {[1, 2, 3].map((sz) => (
                      <button
                        key={sz}
                        onClick={() => setPptFontScale(sz)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                          pptFontScale === sz ? 'bg-amber-500 text-slate-950' : `${surfaceSoft} ${textMuted}`
                        }`}
                      >
                        {sz === 1 ? 'A-' : sz === 2 ? 'A' : 'A+'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => openEditHymnModal(activeHymn)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold ${surfaceSoft} ${textMain}`}
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit Slide
                  </button>
                  <button
                    onClick={() => downloadOfflinePptHtml(true)}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    title="Unduh slide kidung ini sebagai file HTML presentasi offline"
                  >
                    <Download className="h-3.5 w-3.5" /> Unduh PPT Ini
                  </button>
                  <button
                    onClick={() => downloadOfflinePptHtml(false)}
                    className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                    title="Unduh seluruh kidung SPPN 2026 dalam 1 file presentasi proyektor"
                  >
                    <Layers className="h-3.5 w-3.5" /> Semua PPT
                  </button>
                </div>
              </div>

              {/* Panggung Slide */}
              {renderSlideStage(false)}

              {/* Strip Thumbnail Slide untuk lompat instan */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button
                  onClick={() => {
                    setSlideIndex(0);
                    setRevealedSlide(false);
                  }}
                  className={`shrink-0 rounded-xl border px-3.5 py-2 text-left text-xs font-bold transition ${
                    slideIndex === 0 ? 'border-indigo-500 bg-indigo-600 text-white' : `${surface} ${textMain}`
                  }`}
                >
                  <div className="text-[10px] opacity-75">Slide 1</div>
                  <div>Judul</div>
                </button>
                {activeHymn.slides.map((s, idx) => {
                  const targetIdx = idx + 1;
                  const active = slideIndex === targetIdx;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setSlideIndex(targetIdx);
                        setRevealedSlide(false);
                      }}
                      className={`shrink-0 rounded-xl border px-3.5 py-2 text-left text-xs font-bold transition ${
                        active ? 'border-indigo-500 bg-indigo-600 text-white' : `${surface} ${textMain}`
                      }`}
                    >
                      <div className="text-[10px] opacity-75">
                        Slide {targetIdx + 1} {s.highlight ? '★' : ''}
                      </div>
                      <div>{s.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* SUB-TAB 2: HANDOUT 5 BERITA INTERAKTIF */
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {BERITA_DATA.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setSelectedBeritaId(b.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                    selectedBeritaId === b.id
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : `${surface} border ${textMain} hover:border-emerald-400`
                  }`}
                >
                  Berita {b.id}
                </button>
              ))}
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              <div className={`rounded-2xl border p-5 lg:col-span-8 ${surface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      Kidung: {activeBerita.kidung}
                    </span>
                    {activeBerita.linkedHymns.map((hid) => (
                      <button
                        key={hid}
                        onClick={() => openHymnInPpt(hid, false)}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-500/25 dark:text-indigo-300"
                      >
                        <Presentation className="h-3.5 w-3.5" /> Buka PPT
                      </button>
                    ))}
                  </div>
                  <span className={`text-xs font-medium ${textMuted}`}>{activeBerita.verses}</span>
                </div>

                <h2 className={`mt-3 text-xl font-black ${textMain}`}>{activeBerita.title}</h2>

                <div className={`mt-3 rounded-2xl border-l-4 border-amber-500 p-4 text-xs leading-relaxed ${
                  isDark ? 'bg-amber-950/25 text-amber-100' : 'bg-amber-50 text-amber-950'
                }`}>
                  <div className="mb-1 text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    1 Ayat Kunci (Fase 1 Doa-Baca 10')
                  </div>
                  {activeBerita.keyVerseText}
                </div>

                {/* Outline Romawi dengan Centang Studi Interaktif */}
                <div className="mt-5 space-y-4">
                  {activeBerita.outline.map((sec) => {
                    const key = `${activeBerita.id}-${sec.roman}`;
                    const checked = Boolean(data.beritaChecked[key]);
                    return (
                      <div key={sec.roman} className={`rounded-2xl border p-3.5 ${surfaceSoft}`}>
                        <button
                          onClick={() =>
                            setData((prev) => ({
                              ...prev,
                              beritaChecked: { ...prev.beritaChecked, [key]: !checked }
                            }))
                          }
                          className="flex w-full items-start gap-2.5 text-left"
                        >
                          {checked ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          ) : (
                            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                          )}
                          <span className={`text-sm font-extrabold leading-snug ${textMain} ${checked ? 'opacity-65' : ''}`}>
                            <span className="mr-1.5 text-indigo-600 dark:text-indigo-400">{sec.roman}.</span>
                            {sec.title}
                          </span>
                        </button>
                        {sec.points.length > 0 && (
                          <ul className={`ml-7 mt-2 space-y-1.5 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            {sec.points.map((pt, idx) => (
                              <li key={idx}>{pt}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className={`mt-5 rounded-2xl border p-4 text-xs leading-relaxed ${
                  isDark ? 'border-emerald-800 bg-emerald-950/30 text-emerald-100' : 'border-emerald-200 bg-emerald-50 text-emerald-950'
                }`}>
                  <strong className="uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Fokus Berita {activeBerita.id}:{' '}
                  </strong>
                  {activeBerita.fokus}
                </div>
              </div>

              {/* Catatan Sesi untuk Tukar Catatan */}
              <div className={`flex flex-col rounded-2xl border p-5 lg:col-span-4 ${surface}`}>
                <div className="flex items-center justify-between">
                  <h3 className={`text-sm font-extrabold ${textMain}`}>Catatan Berita {activeBerita.id}</h3>
                  <button
                    onClick={() =>
                      copyText(
                        `*Catatan ${activeBerita.title}*\n${data.beritaNotes[activeBerita.id] || '(belum diisi)'}`,
                        'Catatan Berita'
                      )
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${surfaceSoft} ${textMain}`}
                  >
                    <Copy className="h-3 w-3" /> Salin
                  </button>
                </div>
                <p className={`mt-1 text-[11px] ${textMuted}`}>
                  Siap pakai saat <strong>Fase 2 (Tukar Catatan 15')</strong> bersama tim Sport Hall 1–5.
                </p>
                <textarea
                  rows={13}
                  value={data.beritaNotes[activeBerita.id] || ''}
                  onChange={(e) =>
                    setData((prev) => ({
                      ...prev,
                      beritaNotes: { ...prev.beritaNotes, [activeBerita.id]: e.target.value }
                    }))
                  }
                  placeholder={`Tulis poin menyentuh, ayat kunci, dan nikmat dari Berita ${activeBerita.id}...`}
                  className={`mt-3 w-full flex-1 rounded-xl border p-3 text-xs leading-relaxed outline-none focus:ring-2 focus:ring-emerald-500 ${surfaceSoft} ${textMain}`}
                />
                <button
                  onClick={() => {
                    setFlowSubTab('timer');
                    setActiveTab('flow');
                  }}
                  className="mt-3 w-full rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  Buka Timer Group Belajar 45' →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // --- E. PERSIAPAN (PACKING, TRANSPORTASI BUS, LARANGAN & TATA TERTIB) ---
  const renderPrep = () => {
    const categories = ['Khusus FTTI', 'Pakaian', 'Pribadi', 'Sidang'];
    const filteredPack = data.packing.filter((i) =>
      packingFilter === 'todo' ? !i.packed : packingFilter === 'done' ? i.packed : true
    );

    return (
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className={`text-xl font-black ${textMain}`}>Persiapan & Info Penting</h1>
            <p className={`text-xs ${textMuted}`}>Checklist tas, larangan keras, jadwal bus, dan tata tertib SPPN 2026.</p>
          </div>
          <div className={`inline-flex rounded-2xl border p-1 ${surface}`}>
            {[
              { id: 'packing', lbl: `Packing (${metrics.packingPct}%)` },
              { id: 'transport', lbl: 'Bus & Lokasi' },
              { id: 'rules', lbl: 'Tata Tertib' }
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setPrepSubTab(t.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  prepSubTab === t.id ? 'bg-[#1C3B63] text-white dark:bg-indigo-600' : textMuted
                }`}
              >
                {t.lbl}
              </button>
            ))}
          </div>
        </div>

        {prepSubTab === 'packing' && (
          <div className="space-y-5">
            <div className={`rounded-2xl border p-5 ${surface}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className={`text-base font-extrabold ${textMain}`}>
                    Perlengkapan Pribadi, Sidang & FTTI ({metrics.packedCount}/{metrics.totalPack})
                  </h2>
                  <div className="mt-1.5 h-2 w-56 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${metrics.packingPct}%` }} />
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {[
                    { id: 'all', lbl: 'Semua' },
                    { id: 'todo', lbl: 'Belum Siap' },
                    { id: 'done', lbl: 'Sudah Siap' }
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setPackingFilter(f.id)}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        packingFilter === f.id ? 'bg-emerald-600 text-white' : `${surfaceSoft} ${textMuted}`
                      }`}
                    >
                      {f.lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {categories.map((cat) => {
                  const items = filteredPack.filter((i) => i.cat === cat);
                  if (!items.length) return null;
                  return (
                    <div key={cat} className={`rounded-2xl border p-4 ${surfaceSoft}`}>
                      <h3 className={`mb-2.5 text-xs font-black uppercase tracking-wider ${
                        cat === 'Khusus FTTI' ? 'text-amber-600 dark:text-amber-400' : 'text-indigo-600 dark:text-indigo-400'
                      }`}>
                        {cat}
                      </h3>
                      <div className="space-y-2">
                        {items.map((item) => (
                          <div key={item.id} className="flex items-start justify-between gap-2">
                            <button
                              onClick={() =>
                                setData((prev) => ({
                                  ...prev,
                                  packing: prev.packing.map((x) => (x.id === item.id ? { ...x, packed: !x.packed } : x))
                                }))
                              }
                              className="flex flex-1 items-start gap-2.5 text-left text-xs"
                            >
                              {item.packed ? (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                              ) : (
                                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                              )}
                              <span className={item.packed ? 'line-through opacity-55' : textMain}>
                                {item.name}
                                {item.required && !item.packed && (
                                  <span className="ml-1.5 rounded bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-black text-rose-600 dark:text-rose-300">
                                    WAJIB
                                  </span>
                                )}
                              </span>
                            </button>
                            {item.custom && (
                              <button
                                onClick={() => setData((p) => ({ ...p, packing: p.packing.filter((x) => x.id !== item.id) }))}
                                className="text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newPackingName.trim()) return;
                  setData((p) => ({
                    ...p,
                    packing: [
                      ...p.packing,
                      { id: `c-${Date.now()}`, cat: newPackingCat, name: newPackingName.trim(), required: false, packed: false, custom: true }
                    ]
                  }));
                  setNewPackingName('');
                  showToast('Barang ditambahkan ke checklist.');
                }}
                className="mt-4 flex flex-col gap-2 sm:flex-row"
              >
                <select
                  value={newPackingCat}
                  onChange={(e) => setNewPackingCat(e.target.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold outline-none ${surfaceSoft} ${textMain}`}
                >
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  type="text"
                  value={newPackingName}
                  onChange={(e) => setNewPackingName(e.target.value)}
                  placeholder="Tambah barang pribadi (mis. Jaket Bandung, Powerbank)..."
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs outline-none ${surfaceSoft} ${textMain}`}
                />
                <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">
                  + Tambah
                </button>
              </form>
            </div>

            {/* Peringatan Barang Terlarang */}
            <div className="rounded-2xl border-2 border-rose-500/40 bg-rose-500/5 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
                  <div>
                    <h2 className="text-base font-black text-rose-700 dark:text-rose-400">BARANG YANG DILARANG KERAS</h2>
                    <p className="text-xs text-rose-700/80 dark:text-rose-300/80">
                      Jika ditemukan membawa barang terlarang, peserta <strong>TIDAK DIIZINKAN mengikuti kegiatan & akan dipulangkan!</strong>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setData((p) => ({ ...p, prohibitedVerified: !p.prohibitedVerified }))}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white ${
                    data.prohibitedVerified ? 'bg-emerald-600' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {data.prohibitedVerified ? <Check className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                  {data.prohibitedVerified ? 'Tas Aman Terverifikasi ✓' : 'Verifikasi Tas Bebas Larangan'}
                </button>
              </div>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {PROHIBITED_ITEMS.map((item) => (
                  <div key={item.id} className={`rounded-xl border border-rose-200 p-3 dark:border-rose-900/50 ${surface}`}>
                    <div className="text-xs font-extrabold text-rose-600 dark:text-rose-400">✕ {item.name}</div>
                    <p className={`mt-0.5 text-[11px] ${textMuted}`}>{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {prepSubTab === 'transport' && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className={`rounded-2xl border p-5 ${surface}`}>
              <div className="flex items-center justify-between">
                <h2 className={`flex items-center gap-2 text-base font-extrabold ${textMain}`}>
                  <Bus className="h-5 w-5 text-sky-500" /> Pengaturan Bus & Kloter
                </h2>
                <a
                  href="https://bit.ly/BusSPPN26"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
                >
                  bit.ly/BusSPPN26 <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <div className="mt-4 space-y-3">
                <div className={`rounded-xl border p-3.5 ${surfaceSoft}`}>
                  <div className="text-xs font-black text-amber-600 dark:text-amber-400">KLOTER 1 — FTTI (22 Desember 2026)</div>
                  <p className={`mt-1 text-xs ${textMuted}`}>Berangkat lebih awal untuk persiapan FTT Corner, koordinasi musik, dan gladi resik.</p>
                </div>
                <div className={`rounded-xl border p-3.5 ${surfaceSoft}`}>
                  <div className="text-xs font-black text-sky-600 dark:text-sky-400">KLOTER 2 — Hall 3 Jakarta (24 Desember 2026)</div>
                  <ul className={`mt-1.5 space-y-1 text-xs ${textMuted}`}>
                    <li>• Kumpul Hall 3 Jakarta maksimal <strong>09.30 WIB</strong></li>
                    <li>• Berada di titik kumpul bus maksimal <strong>10.30 WIB</strong></li>
                    <li>• Bus berangkat menuju Bandung pukul <strong>11.00 WIB</strong></li>
                  </ul>
                </div>
                <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-200">
                  <strong>Catatan Makan Siang:</strong> Selama perjalanan menuju Bandung disediakan oleh <strong>masing-masing peserta</strong> (panitia tidak menyediakan).
                </div>
              </div>
            </div>

            <div className={`rounded-2xl border p-5 ${surface}`}>
              <h2 className={`flex items-center gap-2 text-base font-extrabold ${textMain}`}>
                <MapPin className="h-5 w-5 text-emerald-500" /> Lokasi & Kontak Darurat Panitia
              </h2>
              <div className={`mt-4 rounded-xl border p-4 ${surfaceSoft}`}>
                <div className={`text-sm font-extrabold ${textMain}`}>Gereja di Bandung (Hall 1 Bandung)</div>
                <p className={`mt-1 text-xs ${textMuted}`}>Jl. Katapang No. 11, Malabar, Kec. Lengkong, Kota Bandung</p>
                <button
                  onClick={() => copyText('Jl. Katapang No. 11, Malabar, Kec. Lengkong, Kota Bandung', 'Alamat Hall 1 Bandung')}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  <Copy className="h-3.5 w-3.5" /> Salin Alamat Lengkap
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {EMERGENCY_CONTACTS.map((c) => (
                  <a
                    key={c.phone}
                    href={`https://wa.me/${c.wa}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center justify-between rounded-xl border p-3 text-xs transition hover:border-emerald-500 ${surfaceSoft}`}
                  >
                    <div>
                      <div className={`font-extrabold ${textMain}`}>{c.name}</div>
                      <div className={`text-[10px] ${textMuted}`}>{c.phone}</div>
                    </div>
                    <Phone className="h-4 w-4 text-emerald-500" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {prepSubTab === 'rules' && (
          <div className={`rounded-2xl border p-5 ${surface}`}>
            <h2 className={`mb-3 text-base font-extrabold ${textMain}`}>Tata Tertib Lengkap SPPN 2026</h2>
            <div className="space-y-2">
              {TATA_TERTIB_SECTIONS.map((sec) => {
                const open = openRuleId === sec.id;
                return (
                  <div key={sec.id} className={`overflow-hidden rounded-xl border ${isDark ? 'border-slate-800' : 'border-stone-200'}`}>
                    <button
                      onClick={() => setOpenRuleId(open ? null : sec.id)}
                      className={`flex w-full items-center justify-between px-4 py-3 text-left text-xs font-extrabold ${surfaceSoft} ${textMain}`}
                    >
                      <span>{sec.title}</span>
                      {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                    {open && (
                      <ol className={`list-decimal space-y-1.5 px-8 py-3.5 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                        {sec.items.map((it, idx) => <li key={idx}>{it}</li>)}
                      </ol>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ============================================================================
  // 7. GERBANG LOGIN PERAN & SHELL UTAMA
  // ============================================================================

  if (!session.loggedIn) {
    const selectedRoleInfo = TEAM_ROLES.find((r) => r.id === loginRole) || TEAM_ROLES[0];
    const needsPin = Boolean(rolePins[loginRole]);

    return (
      <div className={`flex min-h-screen items-center justify-center p-4 ${isDark ? 'dark bg-slate-950 text-slate-100' : 'bg-gradient-to-br from-[#0F2440] via-[#1C3B63] to-[#5C3A18]'}`}>
        <div className={`w-full max-w-2xl overflow-hidden rounded-3xl border shadow-2xl ${isDark ? 'border-slate-800 bg-slate-900' : 'border-white/20 bg-white'}`}>
          {/* Header Portal */}
          <div className="bg-gradient-to-r from-[#0F2440] to-[#1C3B63] p-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-amber-200">
                <Sparkles className="h-3.5 w-3.5" /> PORTAL AKSES TIM SPPN 2026
              </span>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                syncConfig.mode === 'cloud' ? 'bg-emerald-500/25 text-emerald-200' : 'bg-white/15 text-slate-200'
              }`}>
                {syncConfig.mode === 'cloud' ? <Wifi className="h-3.5 w-3.5" /> : <Radio className="h-3.5 w-3.5" />}
                {syncConfig.mode === 'cloud' ? `Cloud Live: ${syncConfig.roomCode}` : 'Database Lokal Real-Time'}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">Saksi-Saksi Kristus yang Setia</h1>
            <p className="mt-1 text-xs text-slate-200 sm:text-sm">
              Pilih peran pelayanan Anda agar hak akses edit & pantauan real-time tertata rapi.
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="p-6 space-y-5">
            {/* Grid Pilihan 7 Peran */}
            <div>
              <label className={`mb-2 block text-xs font-extrabold uppercase tracking-wider ${textMuted}`}>
                1. Pilih Peran Pelayanan Anda
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {TEAM_ROLES.map((r) => {
                  const active = loginRole === r.id;
                  return (
                    <button
                      type="button"
                      key={r.id}
                      onClick={() => {
                        setLoginRole(r.id);
                        setLoginError('');
                        setLoginPin('');
                      }}
                      className={`rounded-2xl border p-3 text-left transition ${
                        active
                          ? 'border-indigo-500 bg-indigo-600/10 ring-2 ring-indigo-500/30'
                          : `${surfaceSoft} hover:border-indigo-300`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-extrabold ${textMain}`}>{r.label}</span>
                        {rolePins[r.id] ? (
                          <Lock className="h-3.5 w-3.5 text-amber-500" />
                        ) : (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                            BEBAS
                          </span>
                        )}
                      </div>
                      <div className={`mt-0.5 text-[11px] ${textMuted}`}>{r.pic}</div>
                    </button>
                  );
                })}
              </div>
              <div className={`mt-2.5 rounded-xl border p-3 text-xs ${surfaceSoft}`}>
                <strong className={textMain}>Hak Akses {selectedRoleInfo.label}:</strong>{' '}
                <span className={textMuted}>{selectedRoleInfo.desc}</span>
              </div>
            </div>

            {/* Input Nama & PIN */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={`mb-1 block text-xs font-bold ${textMuted}`}>2. Nama Anda (Tampil di Log Live)</label>
                <input
                  type="text"
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  placeholder={`mis. ${selectedRoleInfo.pic}`}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500 ${surfaceSoft} ${textMain}`}
                />
              </div>
              <div>
                <label className={`mb-1 block text-xs font-bold ${textMuted}`}>
                  3. PIN Peran {needsPin ? '(Wajib)' : '(Tidak Diperlukan)'}
                </label>
                <input
                  type="password"
                  disabled={!needsPin}
                  value={loginPin}
                  onChange={(e) => {
                    setLoginPin(e.target.value);
                    setLoginError('');
                  }}
                  placeholder={needsPin ? 'Masukkan 4 digit PIN peran...' : 'Langsung klik Masuk'}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 ${surfaceSoft} ${textMain}`}
                />
              </div>
            </div>

            {loginError && (
              <div className="rounded-xl border border-rose-400/50 bg-rose-500/10 px-3.5 py-2.5 text-xs font-bold text-rose-600 dark:text-rose-300">
                {loginError}
              </div>
            )}

            <div className={`rounded-xl border border-indigo-400/30 bg-indigo-500/5 px-3.5 py-2.5 text-[11px] leading-relaxed ${textMuted}`}>
              <strong className={textMain}>PIN Default Uji Coba:</strong> Koordinator <code className="font-bold">2026</code> • Musik <code className="font-bold">1111</code> • GT <code className="font-bold">2222</code> • Corner <code className="font-bold">3333</code> • Kamera <code className="font-bold">4444</code> • Kesaksian <code className="font-bold">5555</code> • Peserta: tanpa PIN. (Koordinator dapat mengubah semua PIN di dalam aplikasi).
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1C3B63] py-3.5 text-sm font-black text-white shadow-lg transition hover:bg-[#142C4A] dark:bg-indigo-600 dark:hover:bg-indigo-700"
            >
              <UserCheck className="h-5 w-5" /> Masuk ke Workspace SPPN 2026
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-200 ${isDark ? 'dark bg-slate-950 text-slate-100' : 'bg-[#F6F5F1] text-slate-900'}`}>
      {/* Top Header Ringkas */}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md ${isDark ? 'border-slate-800 bg-slate-950/90' : 'border-stone-200/80 bg-[#F6F5F1]/90'}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3">
          <button onClick={() => setActiveTab('home')} className="flex items-center gap-2.5 text-left">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1C3B63] to-amber-500 text-white shadow-sm">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <div className={`flex items-center gap-1.5 text-sm font-black tracking-tight ${textMain}`}>
                SPPN 2026
                <span className="rounded-md bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-600 dark:text-indigo-300">
                  v2
                </span>
              </div>
              <div className={`max-w-[140px] truncate text-[10px] font-semibold sm:max-w-none ${textMuted}`}>
                {session.userName} • {currentRoleObj.label}
              </div>
            </div>
          </button>

          {/* Pencarian Global Cepat */}
          <button
            onClick={() => setShowSearchModal(true)}
            className={`hidden flex-1 max-w-xs items-center justify-between rounded-xl border px-3 py-2 text-xs transition lg:flex ${surface} ${textMuted} hover:border-indigo-400`}
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-3.5 w-3.5" /> Cari kidung, berita, jadwal...
            </span>
            <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-bold dark:bg-slate-800">Ctrl K</span>
          </button>

          {/* Tombol Utilitas Kanan */}
          <div className="flex items-center gap-1.5">
            {/* Pill Status Sinkronisasi Database Real-Time */}
            <button
              onClick={() => setShowSyncModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-extrabold transition ${
                syncStatus === 'connected'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : syncStatus === 'error'
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  : `${surface} ${textMain}`
              }`}
              title="Pusat Database Real-Time, Log Aktivitas & Pengaturan Cloud"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  syncStatus === 'connected'
                    ? 'animate-pulse bg-emerald-500'
                    : syncStatus === 'error'
                    ? 'bg-rose-500'
                    : 'bg-amber-500'
                }`}
              />
              <span className="hidden sm:inline">
                {syncStatus === 'connected' ? 'Live Cloud' : syncStatus === 'error' ? 'Offline' : 'Live Lokal'}
              </span>
            </button>

            <button
              onClick={() => setShowSearchModal(true)}
              className={`rounded-xl border p-2 lg:hidden ${surface} ${textMain}`}
              aria-label="Cari cepat"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              onClick={handleExportJSON}
              className={`hidden items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold sm:inline-flex ${surface} ${textMain}`}
              title="Backup Data (.json)"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Backup</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className={`hidden items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold sm:inline-flex ${surface} ${textMain}`}
              title="Impor Backup (.json)"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Impor</span>
            </button>
            <input ref={fileInputRef} type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
            <button
              onClick={() => setData((p) => ({ ...p, darkMode: !p.darkMode }))}
              className={`rounded-xl border p-2 ${surface} ${isDark ? 'text-amber-300' : 'text-slate-700'}`}
              title="Ganti Tema Terang / Gelap"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={handleLogout}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold hover:border-rose-400 hover:text-rose-500 ${surface} ${textMuted}`}
              title="Ganti Peran / Keluar"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Ganti Peran</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mini-Timer Melayang jika timer sedang berjalan di tab lain */}
      {timerRunning && !(activeTab === 'flow' && flowSubTab === 'timer') && (
        <div className="fixed right-4 top-16 z-40 flex items-center gap-2 rounded-full bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xl">
          <Clock className="h-3.5 w-3.5 animate-spin" />
          <span>{GROUP_STUDY_PHASES[phaseIndex].short}:</span>
          <span className="font-mono font-black">{formatTimer(timeLeft)}</span>
          <button
            onClick={() => {
              setFlowSubTab('timer');
              setActiveTab('flow');
            }}
            className="ml-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] hover:bg-white/30"
          >
            Buka
          </button>
        </div>
      )}

      {/* Layout Utama */}
      <div className="mx-auto flex max-w-7xl gap-6 px-4 pb-24 pt-6 md:pb-10">
        {/* Sidebar Desktop */}
        <aside className="hidden w-56 shrink-0 md:block">
          <nav className="sticky top-20 space-y-1.5">
            {navTabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition ${
                    active
                      ? 'bg-[#1C3B63] text-white shadow-md dark:bg-indigo-600'
                      : `${textMuted} hover:bg-stone-200/60 dark:hover:bg-slate-900`
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}

            <div className={`mt-5 rounded-2xl border p-4 text-xs ${surface}`}>
              <div className={`flex items-center gap-1.5 font-extrabold ${textMain}`}>
                <Info className="h-3.5 w-3.5 text-indigo-500" /> Ringkasan Cepat
              </div>
              <div className="mt-2.5 space-y-2">
                <div>
                  <div className="flex justify-between text-[11px]">
                    <span className={textMuted}>FTTI</span>
                    <span className="font-bold">{metrics.ministryPct}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className="h-full bg-amber-500" style={{ width: `${metrics.ministryPct}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[11px]">
                    <span className={textMuted}>Packing</span>
                    <span className="font-bold">{metrics.packingPct}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className="h-full bg-emerald-500" style={{ width: `${metrics.packingPct}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </nav>
        </aside>

        {/* Konten Aktif */}
        <main className="min-w-0 flex-1">
          {activeTab === 'home' && renderHome()}
          {activeTab === 'flow' && renderFlow()}
          {activeTab === 'ftti' && renderFtti()}
          {activeTab === 'ppt' && renderPptAndBerita()}
          {activeTab === 'prep' && renderPrep()}
        </main>
      </div>

      {/* Bottom Navigation Mobile (5 Tab Bersih & Besar untuk Jempol) */}
      <nav className={`fixed bottom-0 left-0 right-0 z-30 border-t px-2 py-1.5 backdrop-blur-lg md:hidden ${
        isDark ? 'border-slate-800 bg-slate-950/95' : 'border-stone-200 bg-white/95'
      }`}>
        <div className="grid grid-cols-5 gap-1">
          {navTabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex flex-col items-center justify-center rounded-xl py-2 text-[10px] font-extrabold transition ${
                  active ? 'bg-[#1C3B63] text-white dark:bg-indigo-600' : textMuted
                }`}
              >
                <Icon className="mb-0.5 h-4 w-4" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ==================================================================== */}
      {/* MODALS: PENCARIAN GLOBAL, EDITOR SLIDE PPT, LAPORAN WA, DARURAT, RESET */}
      {/* ==================================================================== */}

      {/* Modal Pencarian Global */}
      {showSearchModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-16 backdrop-blur-sm">
          <div className={`w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl ${surface}`}>
            <div className={`flex items-center gap-2 border-b px-4 py-3 ${isDark ? 'border-slate-800' : 'border-stone-200'}`}>
              <Search className="h-4 w-4 text-indigo-500" />
              <input
                autoFocus
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Ketik: S. 603, Berita 3, Jas, Bus, Grouping..."
                className={`flex-1 bg-transparent text-sm outline-none ${textMain}`}
              />
              <button onClick={() => setShowSearchModal(false)} className={textMuted}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-3">
              {!globalQuery.trim() ? (
                <div className={`p-4 text-center text-xs ${textMuted}`}>
                  Cari langsung judul kidung, nomor ayat, jadwal sesi, atau barang bawaan.
                </div>
              ) : searchResults.length === 0 ? (
                <div className={`p-4 text-center text-xs ${textMuted}`}>Tidak ditemukan hasil untuk "{globalQuery}".</div>
              ) : (
                <div className="space-y-1.5">
                  {searchResults.map((r, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        r.action();
                        setShowSearchModal(false);
                        setGlobalQuery('');
                      }}
                      className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition hover:border-indigo-400 ${surfaceSoft}`}
                    >
                      <div className="min-w-0 pr-3">
                        <div className={`truncate text-xs font-extrabold ${textMain}`}>{r.title}</div>
                        <div className={`truncate text-[11px] ${textMuted}`}>{r.sub}</div>
                      </div>
                      <span className="shrink-0 rounded-md bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                        {r.type}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Editor / Tambah Slide PPT Kidung */}
      {editingHymnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <form onSubmit={saveHymnSlides} className={`max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border p-5 shadow-2xl ${surface}`}>
            <div className="flex items-center justify-between">
              <h3 className={`text-base font-black ${textMain}`}>
                {editHymnForm.id ? 'Edit Slide PPT Kidung' : 'Tambah Deck PPT Kidung Baru'}
              </h3>
              <button type="button" onClick={() => setEditingHymnModal(false)} className={textMuted}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={`mb-1 block font-bold ${textMuted}`}>Kode</label>
                  <input
                    type="text"
                    value={editHymnForm.code}
                    onChange={(e) => setEditHymnForm({ ...editHymnForm, code: e.target.value })}
                    className={`w-full rounded-xl border px-3 py-2 outline-none ${surfaceSoft} ${textMain}`}
                  />
                </div>
                <div className="col-span-2">
                  <label className={`mb-1 block font-bold ${textMuted}`}>Judul Kidung</label>
                  <input
                    required
                    type="text"
                    value={editHymnForm.title}
                    onChange={(e) => setEditHymnForm({ ...editHymnForm, title: e.target.value })}
                    className={`w-full rounded-xl border px-3 py-2 outline-none ${surfaceSoft} ${textMain}`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`mb-1 block font-bold ${textMuted}`}>Nada Dasar / Sesi</label>
                  <input
                    type="text"
                    value={editHymnForm.keySig}
                    onChange={(e) => setEditHymnForm({ ...editHymnForm, keySig: e.target.value })}
                    className={`w-full rounded-xl border px-3 py-2 outline-none ${surfaceSoft} ${textMain}`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block font-bold ${textMuted}`}>Catatan Singkat</label>
                  <input
                    type="text"
                    value={editHymnForm.note}
                    onChange={(e) => setEditHymnForm({ ...editHymnForm, note: e.target.value })}
                    className={`w-full rounded-xl border px-3 py-2 outline-none ${surfaceSoft} ${textMain}`}
                  />
                </div>
              </div>
              <div>
                <label className={`mb-1 block font-bold ${textMuted}`}>
                  Isi Slide (Pisahkan setiap slide dengan 1 baris kosong; gunakan [Bait 1 *] untuk bintang Wajib/Koor)
                </label>
                <textarea
                  rows={10}
                  value={editHymnForm.rawSlides}
                  onChange={(e) => setEditHymnForm({ ...editHymnForm, rawSlides: e.target.value })}
                  className={`w-full rounded-xl border p-3 font-mono text-xs leading-relaxed outline-none ${surfaceSoft} ${textMain}`}
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingHymnModal(false)}
                className={`rounded-xl px-4 py-2 text-xs font-bold ${surfaceSoft} ${textMuted}`}
              >
                Batal
              </button>
              <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700">
                Simpan Slide PPT
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Generator Laporan Progres WhatsApp */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className={`w-full max-w-lg rounded-2xl border p-5 shadow-2xl ${surface}`}>
            <div className="flex items-center justify-between">
              <h3 className={`flex items-center gap-2 text-base font-black ${textMain}`}>
                <Share2 className="h-5 w-5 text-emerald-500" /> Laporan Progres FTTI (Siap WA)
              </h3>
              <button onClick={() => setShowReportModal(false)} className={textMuted}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <pre className={`mt-3 max-h-80 overflow-y-auto whitespace-pre-wrap rounded-xl border p-3.5 font-sans text-xs leading-relaxed ${surfaceSoft} ${textMain}`}>
              {whatsappReportText}
            </pre>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => copyText(whatsappReportText, 'Laporan Progres WA')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Copy className="h-4 w-4" /> Salin Teks WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Kontak Darurat */}
      {showEmergencyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl ${surface}`}>
            <div className="flex items-center justify-between">
              <h3 className={`flex items-center gap-2 text-base font-black ${textMain}`}>
                <Phone className="h-5 w-5 text-rose-500" /> Kontak Darurat SPPN 2026
              </h3>
              <button onClick={() => setShowEmergencyModal(false)} className={textMuted}><X className="h-5 w-5" /></button>
            </div>
            <div className="mt-4 space-y-2.5">
              {EMERGENCY_CONTACTS.map((c) => (
                <div key={c.phone} className={`flex items-center justify-between rounded-xl border p-3 ${surfaceSoft}`}>
                  <div>
                    <div className={`text-sm font-bold ${textMain}`}>{c.name}</div>
                    <div className={`text-xs ${textMuted}`}>{c.role} • {c.phone}</div>
                  </div>
                  <div className="flex gap-1.5">
                    <a
                      href={`tel:${c.phone.replace(/-/g, '')}`}
                      className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-slate-700"
                    >
                      Telp
                    </a>
                    <a
                      href={`https://wa.me/${c.wa}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      WA
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Pusat Database Real-Time, Log Aktivitas, Cloud Sync & Kelola PIN */}
      {showSyncModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className={`max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-5 shadow-2xl ${surface}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className={`flex items-center gap-2 text-base font-black ${textMain}`}>
                  <Radio className="h-5 w-5 text-indigo-500" /> Pusat Database Real-Time & Konektor Tim
                </h3>
                <p className={`text-xs ${textMuted}`}>
                  Pantau aktivitas live, hubungkan Firebase/Vercel Cloud, atau atur PIN peran.
                </p>
              </div>
              <button onClick={() => setShowSyncModal(false)} className={textMuted}>
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Tab Navigasi Modal Sync */}
            <div className={`mt-4 inline-flex rounded-xl border p-1 ${surfaceSoft}`}>
              <button
                type="button"
                onClick={() => setSyncModalTab('live')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  syncModalTab === 'live' ? 'bg-indigo-600 text-white shadow-sm' : textMuted
                }`}
              >
                Aktivitas Live ({activityLog.length})
              </button>
              <button
                type="button"
                onClick={() => setSyncModalTab('cloud')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  syncModalTab === 'cloud' ? 'bg-indigo-600 text-white shadow-sm' : textMuted
                }`}
              >
                Konektor Cloud / Vercel
              </button>
              {session.roleId === 'koordinator' && (
                <button
                  type="button"
                  onClick={() => setSyncModalTab('pins')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    syncModalTab === 'pins' ? 'bg-amber-600 text-white shadow-sm' : textMuted
                  }`}
                >
                  Kelola PIN Peran
                </button>
              )}
            </div>

            {/* TAB 1: LOG AKTIVITAS LIVE & ANGGOTA AKTIF */}
            {syncModalTab === 'live' && (
              <div className="mt-4 space-y-4 text-xs">
                <div className={`rounded-2xl border p-3.5 ${surfaceSoft}`}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className={`font-extrabold ${textMain}`}>Anggota Tim Terdeteksi</span>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      {Math.max(1, Object.keys(onlineMembers).length)} Perangkat
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.keys(onlineMembers).length === 0 ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        {session.userName} ({currentRoleObj.label})
                      </span>
                    ) : (
                      Object.entries(onlineMembers).map(([k, m]) => (
                        <span
                          key={k}
                          className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-300"
                        >
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          {m.name} ({m.roleLabel})
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className={`font-extrabold ${textMain}`}>Riwayat Perubahan Terbaru</span>
                    {lastSyncTime && <span className={`text-[10px] ${textMuted}`}>Sinkron: {lastSyncTime}</span>}
                  </div>
                  <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                    {activityLog.map((log) => (
                      <div key={log.id} className={`flex items-start justify-between gap-3 rounded-xl border p-3 ${surfaceSoft}`}>
                        <div>
                          <span className={`font-extrabold ${textMain}`}>{log.user}</span>{' '}
                          <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                            {log.roleLabel}
                          </span>
                          <div className={`mt-0.5 ${textMuted}`}>{log.action}</div>
                        </div>
                        <span className={`shrink-0 font-mono text-[10px] ${textMuted}`}>{log.time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: SETUP CLOUD REALTIME (KONEKTOR FIREBASE / VERCEL API) */}
            {syncModalTab === 'cloud' && (
              <div className="mt-4 space-y-4 text-xs">
                {/* Panel Diagnostik Konektor */}
                <div className={`rounded-2xl border p-4 ${surfaceSoft}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className={`flex items-center gap-2 font-extrabold ${textMain}`}>
                      <Cloud className="h-4 w-4 text-indigo-500" />
                      {syncConfig.mode === 'cloud'
                        ? `Konektor Cloud Aktif (${syncConfig.provider === 'firebase' ? 'Firebase RTDB' : 'Vercel API'})`
                        : 'Mode Lokal Real-Time (Belum Terhubung Cloud)'}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {streamActive && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          <Zap className="h-3 w-3" /> SSE Instan
                        </span>
                      )}
                      {syncLatencyMs !== null && syncConfig.mode === 'cloud' && (
                        <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                          {syncLatencyMs} ms
                        </span>
                      )}
                      {pendingPushCount > 0 && (
                        <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                          Antrean Offline: {pendingPushCount}
                        </span>
                      )}
                      {!isBrowserOnline && (
                        <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                          HP Offline
                        </span>
                      )}
                    </div>
                  </div>
                  <p className={`mt-1.5 leading-relaxed ${textMuted}`}>
                    Konektor ini otomatis menyinkronkan progres FTTI, PPT Kidung, & Log Pemuda antar semua HP secara <strong>real-time</strong>, serta menampung perubahan saat sinyal putus di perjalanan lalu mengirim otomatis begitu sinyal kembali.
                  </p>
                </div>

                {/* Pilihan Tipe Konektor */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setProviderInput('firebase')}
                    className={`rounded-xl border p-3 text-left transition ${
                      providerInput === 'firebase'
                        ? 'border-indigo-500 bg-indigo-600/10 ring-2 ring-indigo-500/25'
                        : surfaceSoft
                    }`}
                  >
                    <div className={`font-extrabold ${textMain}`}>Firebase Realtime DB</div>
                    <div className={`mt-0.5 text-[10px] ${textMuted}`}>Gratis, instan &lt;1 detik (SSE), tinggal tempel URL</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setProviderInput('custom_api')}
                    className={`rounded-xl border p-3 text-left transition ${
                      providerInput === 'custom_api'
                        ? 'border-indigo-500 bg-indigo-600/10 ring-2 ring-indigo-500/25'
                        : surfaceSoft
                    }`}
                  >
                    <div className={`font-extrabold ${textMain}`}>Custom Vercel API</div>
                    <div className={`mt-0.5 text-[10px] ${textMuted}`}>Hubungkan ke endpoint /api/sppn-sync milik sendiri</div>
                  </button>
                </div>

                {/* Form Koneksi */}
                <form onSubmit={connectToCloudDb} className="space-y-3">
                  <div>
                    <label className={`mb-1 block font-bold ${textMuted}`}>
                      {providerInput === 'firebase' ? 'URL Firebase Realtime Database' : 'URL Endpoint API (GET & PUT JSON)'}
                    </label>
                    <input
                      type="text"
                      value={cloudUrlInput}
                      onChange={(e) => setCloudUrlInput(e.target.value)}
                      placeholder={
                        providerInput === 'firebase'
                          ? 'https://sppn-2026-default-rtdb.asia-southeast1.firebasedatabase.app'
                          : 'https://web-anda.vercel.app/api/sppn-sync'
                      }
                      className={`w-full rounded-xl border px-3 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500 ${surfaceSoft} ${textMain}`}
                    />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className={`mb-1 block font-bold ${textMuted}`}>Kode Ruang Tim (Room Code)</label>
                      <input
                        type="text"
                        value={roomCodeInput}
                        onChange={(e) => setRoomCodeInput(e.target.value)}
                        placeholder="SPPN2026"
                        className={`w-full rounded-xl border px-3 py-2.5 font-mono font-bold outline-none focus:ring-2 focus:ring-indigo-500 ${surfaceSoft} ${textMain}`}
                      />
                    </div>
                    {providerInput === 'custom_api' && (
                      <div>
                        <label className={`mb-1 block font-bold ${textMuted}`}>API Bearer Token (Opsional)</label>
                        <input
                          type="password"
                          value={apiKeyInput}
                          onChange={(e) => setApiKeyInput(e.target.value)}
                          placeholder="Token rahasia server..."
                          className={`w-full rounded-xl border px-3 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500 ${surfaceSoft} ${textMain}`}
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 font-bold text-white hover:bg-indigo-700">
                      <Wifi className="h-4 w-4" /> Hubungkan & Tes Konektor
                    </button>
                    {syncConfig.mode === 'cloud' && (
                      <>
                        <button
                          type="button"
                          onClick={forceSyncNow}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-bold ${surfaceSoft} ${textMain}`}
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Sinkron Paksa
                        </button>
                        <button
                          type="button"
                          onClick={copyMagicInviteLink}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 font-bold text-white hover:bg-emerald-700"
                        >
                          <Link2 className="h-4 w-4" /> Salin Link Auto-Sync
                        </button>
                        <button
                          type="button"
                          onClick={shareInviteToWhatsApp}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3.5 py-2.5 font-bold text-white hover:bg-green-700"
                        >
                          <Send className="h-3.5 w-3.5" /> Kirim ke Grup WA
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSyncConfig({ mode: 'local', provider: 'firebase', dbUrl: '', roomCode: DEFAULT_ROOM_CODE, apiKey: '' });
                            setSyncStatus('local');
                            setStreamActive(false);
                            showToast('Konektor diputuskan. Kembali ke Mode Lokal.');
                          }}
                          className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 font-bold ${surfaceSoft} ${textMuted}`}
                        >
                          <WifiOff className="h-3.5 w-3.5" /> Putuskan
                        </button>
                      </>
                    )}
                  </div>
                </form>

                {/* Panduan Cepat Rules Firebase & Vercel Env Var */}
                {providerInput === 'firebase' && (
                  <div className={`rounded-2xl border p-3.5 ${surfaceSoft}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-extrabold ${textMain}`}>Template Rules Firebase (Salin ke Tab "Rules" RTDB)</span>
                      <button
                        type="button"
                        onClick={() => copyText(FIREBASE_RULES_TEMPLATE, 'Rules Firebase')}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-300"
                      >
                        <Copy className="h-3 w-3" /> Salin Rules
                      </button>
                    </div>
                    <pre className={`mt-2 overflow-x-auto rounded-xl border p-2.5 font-mono text-[11px] ${surface} ${textMain}`}>
                      {FIREBASE_RULES_TEMPLATE}
                    </pre>
                    <p className={`mt-2 text-[11px] leading-relaxed ${textMuted}`}>
                      <strong>Tips Vercel:</strong> Setelah deploy di Vercel, Anda cukup mengisi URL Firebase di atas lalu klik <strong>Kirim ke Grup WA</strong> — atau tambahkan Environment Variable <code className="font-bold">REACT_APP_FIREBASE_DB_URL</code> di Dashboard Vercel agar otomatis aktif untuk semua pengunjung tanpa link khusus.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: KELOLA PIN PERAN (KHUSUS KOORDINATOR) */}
            {syncModalTab === 'pins' && session.roleId === 'koordinator' && (
              <div className="mt-4 space-y-3 text-xs">
                <p className={textMuted}>
                  Sebagai Koordinator, Anda dapat mengubah PIN login setiap divisi. Perubahan otomatis disinkronkan ke seluruh tim.
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {TEAM_ROLES.map((r) => (
                    <div key={r.id} className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${surfaceSoft}`}>
                      <div>
                        <div className={`font-extrabold ${textMain}`}>{r.label}</div>
                        <div className={`text-[10px] ${textMuted}`}>{r.pic}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <KeyRound className="h-3.5 w-3.5 text-amber-500" />
                        <input
                          type="text"
                          value={rolePins[r.id] || ''}
                          onChange={(e) => setRolePins((prev) => ({ ...prev, [r.id]: e.target.value }))}
                          placeholder="Bebas"
                          className={`w-20 rounded-lg border px-2 py-1 text-center font-mono font-bold outline-none ${surface} ${textMain}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => {
                    logTeamAction('Koordinator memperbarui konfigurasi PIN akses peran.');
                    showToast('Pengaturan PIN baru tersimpan & disinkronkan!');
                  }}
                  className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
                >
                  Simpan & Sinkronkan Semua PIN
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Toast Notifikasi */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xl dark:bg-amber-400 dark:text-slate-950 md:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}