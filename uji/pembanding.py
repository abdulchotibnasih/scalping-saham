"""Pembanding independen untuk mesin.js.

Aturan bursa dan simulasinya ditulis ulang dari nol dengan cara yang berbeda (indikator dihitung
langsung dari definisinya, tanpa rumus berjalan). Kalau kedua program sepakat transaksi per transaksi,
kecil kemungkinan keduanya salah di tempat yang sama.

Jalankan: node uji/ekspor.js && python3 uji/pembanding.py
"""
import calendar
import datetime as dt
import json
import math
import os
import sys
import tempfile
from collections import Counter

X = json.load(open(os.path.join(tempfile.gettempdir(), "scalping-ekspor.json")))
E = 1e-9


def tick(p):
    for atas, f in ((200, 1), (500, 2), (2000, 5), (5000, 10)):
        if p < atas:
            return f
    return 25


def bawahkan(p, f):
    return math.floor(p / f + E) * f


def ataskan(p, f):
    return math.ceil(p / f - E) * f


def limit(ref, tgl, papan):
    """Fraksi, ARA, dan ARB satu hari dari penutupan kemarin."""
    f, d = tick(ref), dt.date.fromisoformat(tgl)
    if papan == "akselerasi":
        return (f, ref + 1, max(1, ref - 1)) if ref <= 10 else (f, bawahkan(ref * 1.1, f), max(1, ataskan(ref * 0.9, f)))
    ara = 0.35 if ref <= 200 else 0.25 if ref <= 5000 else 0.20
    if d >= dt.date(2026, 10, 19):
        arb = 0.07
    elif d >= dt.date(2025, 4, 8):
        arb = 0.15
    else:
        sys.exit("tanggal di luar cakupan pembanding")
    atas, bawah = bawahkan(ref * (1 + ara), f), ataskan(ref * (1 - arb), f)
    if d >= dt.date(2026, 9, 28):
        if ref <= 10:
            atas = ref + 1
        if ref <= (14 if d >= dt.date(2026, 10, 20) else 10):
            bawah = ref - 1
        return f, atas, max(1, bawah)
    return f, atas, max(50, bawah)


class Hari:
    def __init__(self, tgl, idx, kemarin, tutup, D):
        B = D["bar"]
        self.tutup = tutup  # harga lelang pra-penutupan
        self.tgl, self.idx, self.jumat = tgl, idx, dt.date.fromisoformat(tgl).weekday() == 4
        hi, lo = max(B[i][3] for i in idx), min(B[i][4] for i in idx)
        self.ref = kemarin if kemarin is not None else B[idx[0]][2]
        self.f, self.atas, self.bawah = limit(self.ref, tgl, D["papan"])
        if hi > self.atas * 1.01 or lo < self.bawah * 0.99:
            self.ref = B[idx[0]][2]
            self.f, self.atas, self.bawah = limit(self.ref, tgl, D["papan"])
            self.atas, self.bawah = max(self.atas, hi), min(self.bawah, lo)

    def menit(self, t):
        """menit bursa sejak pembukaan, istirahat tidak dihitung"""
        pagi = 150 if self.jumat else 180
        return t - 540 if t < 780 else pagi + t - (840 if self.jumat else 810)

    def akhir_pagi(self, t):
        return t < 780 and t >= (690 if self.jumat else 720) - 5


def susun(D):
    hari, kemarin, per, lelang = [], D["ref0"], {}, dict(D["lelang"])
    for i, b in enumerate(D["bar"]):
        per.setdefault(b[0], []).append(i)
    for tgl, idx in per.items():
        hari.append(Hari(tgl, idx, kemarin, lelang[tgl], D))
        kemarin = lelang[tgl]
    return hari


def saring(D, hari, s, ya):
    """dua saringan tambahan yang berlaku untuk semua strategi: di atas VWAP, dan rentang kenaikan"""
    B, sisa = D["bar"], set()
    for h in hari:
        pv = q = 0
        for i in h.idx:
            _, _, _, hi, lo, c, v = B[i]
            pv, q = pv + (hi + lo + c) / 3 * v, q + v
            vw = pv / q if q > 0 else (hi + lo + c) / 3
            if i in ya and not (s["atasVwap"] and not c > vw * (1 + E)) and not (s["saringNaik"] and not s["naikMin"] - E <= (c / h.ref - 1) * 100 <= s["naikMaks"] + E):
                sisa.add(i)
    return sisa


def sinyal_sore(D, hari, par):
    """Sore kuat, dinilai sekali sehari di bar terakhir sesi 2.

    Naik k% sampai n% dari penutupan kemarin, naik minimal m% dari penutupan seminggu lalu, naik paling banyak b%
    dari penutupan sebulan lalu (b = 1000 berarti tanpa batas), rata-rata jarak
    tertinggi ke terendah 14 hari sebelumnya minimal r% dari penutupan kemarin, minimal j% (dari penutupan
    kemarin) di bawah tertinggi hari ini, 1 tick paling besar t% harga, dan harganya di bawah Rp h.
    """
    B, ya, lebar, tutup = D["bar"], set(), [], {}
    for h in hari:
        tgl = dt.date.fromisoformat(h.tgl)
        puncak, dasar = max(B[i][3] for i in h.idx), min(B[i][4] for i in h.idx)
        seminggu = [d for d in tutup if (tgl - d).days >= 7]
        bulan, tahun = (tgl.month - 1, tgl.year) if tgl.month > 1 else (12, tgl.year - 1)
        sebulan = [d for d in tutup if d <= dt.date(tahun, bulan, min(tgl.day, calendar.monthrange(tahun, bulan)[1]))]
        lalu, c, akhir = lebar[-14:], B[h.idx[-1]][5], h.idx[-1]
        lebar.append(puncak - dasar)
        cukup = B[akhir][1] > 780 and seminggu and len(lalu) >= 7
        if cukup:
            naik, pekan = 100 * (c - h.ref) / h.ref, 100 * (c - tutup[max(seminggu)]) / tutup[max(seminggu)]
            gerak, jarak = 100 * sum(lalu) / len(lalu) / h.ref, 100 * (puncak - c) / h.ref
            if par["k"] - E <= naik <= par["n"] + E and pekan >= par["m"] - E and gerak >= par["r"] - E and jarak >= par["j"] - E and 100 * h.f / c <= par["t"] + E and c < par["h"]:
                if par["b"] < 1000 and not (sebulan and 100 * (c - tutup[max(sebulan)]) / tutup[max(sebulan)] <= par["b"] + E):
                    tutup[tgl] = h.tutup
                    continue
                ya.add(akhir)
        tutup[tgl] = h.tutup
    return ya


def sinyal(D, hari, s, par):
    if s["strategi"] == "sore":
        ya = sinyal_sore(D, hari, par)
        return saring(D, hari, s, ya) if s["atasVwap"] or s["saringNaik"] else ya
    B, N, K, st = D["bar"], par["n"], par["k"], s["strategi"]
    M, O, H, L, C, V = ([b[k] for b in B] for k in range(1, 7))
    n, ya = len(B), set()

    def ema(k):
        e, a = [C[0]], 2 / (k + 1)
        for x in C[1:]:
            e.append(e[-1] * (1 - a) + a * x)
        return e

    vw = [0] * n
    for h in hari:
        for z, i in enumerate(h.idx):
            r = h.idx[: z + 1]
            q = sum(V[j] for j in r)
            vw[i] = sum((H[j] + L[j] + C[j]) / 3 * V[j] for j in r) / q if q > 0 else (H[i] + L[i] + C[i]) / 3
    ramai = lambda i, k: K <= 0 or (i >= k and sum(V[i - k : i]) > 0 and V[i] >= K * sum(V[i - k : i]) / k)
    if st == "ema":
        cepat, lambat = ema(N), ema(K)
    if st == "vwap":
        tren = ema(N)
    if st == "rsi":
        R = [None] * n
        u = [0] + [max(C[i] - C[i - 1], 0) for i in range(1, n)]
        t = [0] + [max(C[i - 1] - C[i], 0) for i in range(1, n)]
        au, at = sum(u[1 : N + 1]) / N, sum(t[1 : N + 1]) / N
        for i in range(N, n):
            if i > N:
                au, at = (au * (N - 1) + u[i]) / N, (at * (N - 1) + t[i]) / N
            R[i] = 50 if au + at == 0 else 100 * au / (au + at)
    for h in hari:
        I, sudah = h.idx, False
        rentang = [H[i] for i in I if M[i] < 540 + N]
        tunggu = next((z for z, i in enumerate(I) if M[i] + 5 >= 540 + N), None) if st in ("openlow", "bpjs") else None
        for z, i in enumerate(I):
            ok = False
            if st == "breakout":
                ok = z >= N and C[i] > max(H[j] for j in I[z - N : z]) and C[i] > O[i] and ramai(i, N)
            elif st == "orb":
                if not sudah and rentang and M[i] >= 540 + N and C[i] > max(rentang) and ramai(i, 12):
                    ok = sudah = True
            elif st == "openlow":
                ok = z == tunggu and min(L[j] for j in I[: z + 1]) >= O[I[0]] and C[i] > O[I[0]] and C[i] >= O[I[0]] * (1 + K / 100)
            elif st == "bpjs":
                ok = z == tunggu and C[i] > O[I[0]] and C[i] >= h.ref * (1 + K / 100)
            elif st == "bsjp":
                hi, lo = max(H[j] for j in I[: z + 1]), min(L[j] for j in I[: z + 1])
                ok = M[i] > 780 and hi > lo and C[i] >= h.ref * (1 + K / 100) and (C[i] - lo) / (hi - lo) >= N / 100 - E
            elif z > 0:
                if st == "vwap":
                    ok = i >= N and C[i - 1] > vw[i - 1] * (1 + E) and tren[i] - tren[i - 1] > C[i] * E and L[i] <= vw[i] * (1 + K / 100) and C[i] > vw[i] * (1 + E) and C[i] > O[i]
                if st == "ema":
                    ok = N < K <= i and cepat[i] - lambat[i] > C[i] * E and cepat[i - 1] - lambat[i - 1] <= C[i - 1] * E
                if st == "rsi":
                    ok = R[i - 1] is not None and R[i - 1] < K <= R[i]
            naik = (C[i] / h.ref - 1) * 100
            if ok and s["atasVwap"] and not C[i] > vw[i] * (1 + E):
                ok = False
            if ok and s["saringNaik"] and not s["naikMin"] - E <= naik <= s["naikMaks"] + E:
                ok = False
            if ok:
                ya.add(i)
    return ya


def jalan_sore(D, hari, s, par, sig):
    """Sore kuat: beli di harga penutupan, jual di harga pembukaan hari berikutnya. Tanpa target, stop, dan batas harian.

    Limit belinya harga tertinggi yang masih memenuhi syarat: j% di bawah tertinggi, naik paling banyak n%, di bawah ARA,
    di bawah Rp h, dan paling jauh 5 tick di atas harga terakhir.
    Kalau pembukaannya terkunci ARB, dijual di harga buka bar pertama yang ada pembelinya.
    """
    B, fb, fj = D["bar"], s["feeB"] / 100, s["feeJ"] / 100
    kas = puncak = s["modal"]
    trx, pegang, meterai, dd, lewat = [], None, 0, 0.0, Counter(ara=0, modal=0, volume=0, antre=0, lelang=0)
    for x, h in enumerate(hari):
        putaran, perubahan = 0, []

        def jual(i, harga, selip, sebab):
            nonlocal putaran, pegang, kas
            jadi = max(h.bawah, harga - selip * h.f)
            laba = pegang["q"] * (jadi * (1 - fj) - pegang["b"] * (1 + fb))
            trx.append([pegang["i"], i, pegang["b"], jadi, pegang["q"], sebab, laba])
            putaran, pegang, kas = putaran + jadi * pegang["q"], None, kas + laba
            perubahan.append(kas)

        if pegang:
            bebas = [i for i in h.idx if B[i][3] > h.bawah]  # bar yang ada pembelinya di atas ARB
            pertama = h.idx[0]
            if bebas and bebas[0] == pertama and not pegang["macet"]:
                jual(pertama, B[pertama][2], s["selipL"], "pagi")
            elif bebas:
                jual(bebas[0], B[bebas[0]][2], s["selip"], "arb")
            else:
                pegang["macet"] = True
        akhir = h.idx[-1]
        if pegang is None and akhir in sig and x < len(hari) - 1:
            p = h.tutup
            tertinggi = max(B[i][3] for i in h.idx)
            limit = min(bawahkan(tertinggi - par["j"] / 100 * h.ref, h.f), bawahkan(h.ref * (1 + par["n"] / 100), h.f), h.atas - h.f, ataskan(par["h"], h.f) - h.f, B[akhir][5] + 5 * h.f)
            b = min(p + s["selipL"] * h.f, h.atas)
            ramai = (sum(B[k][6] for k in range(akhir - 20, akhir)) / 20 if akhir >= 20 else 0) * s["bagian"] / 10_000 if s["bagian"] > 0 else math.inf
            lot = math.floor(min(kas * (1 - s["kas"] / 100) / s["posisi"] / (b * (1 + fb)) / 100, ramai) + E)
            if p >= h.atas:
                lewat["ara"] += 1
            elif p > limit + E:
                lewat["lelang"] += 1
            elif lot < 1:
                lewat["volume" if ramai < 1 else "modal"] += 1
            else:
                pegang = dict(i=akhir, b=b, q=lot * 100, macet=False)
                putaran += b * lot * 100
        if s["meterai"] and putaran > 10_000_000:
            meterai, kas = meterai + 10_000, kas - 10_000
            perubahan.append(kas)
        for v in perubahan:
            puncak = max(puncak, v)
            dd = max(dd, (puncak - v) / puncak)
    if pegang:  # data habis saat masih terkunci ARB: dinilai di harga terakhir tanpa slippage
        laba = pegang["q"] * (B[-1][5] * (1 - fj) - pegang["b"] * (1 + fb))
        trx.append([pegang["i"], len(B) - 1, pegang["b"], B[-1][5], pegang["q"], "arb", laba])
        kas += laba
    return trx, kas, meterai, dd * 100, lewat, pegang is not None


def jalan(D, hari, s, sig):
    B, fb, fj = D["bar"], s["feeB"] / 100, s["feeJ"] / 100
    cepat, inap, bid = s["strategi"] not in ("bpjs", "bsjp"), s["strategi"] == "bsjp", s["caraBeli"] == "antre"
    eq, trx, P, meterai, puncak, dd = s["modal"], [], None, 0, s["modal"], 0.0
    lewat = Counter(ara=0, modal=0, volume=0, antre=0, lelang=0)

    def jam_boleh(h, i, z):
        """bolehkah order beli dipasang di bar i?"""
        if z == 0:
            return False
        t, t0 = B[i][1], B[h.idx[z - 1]][1]
        if (t < 780) != (t0 < 780):
            return False
        if inap:
            return t > 780 and t >= s["jamSore"] > t0
        if not (s["s1"] and s["a1"] <= t <= s["b1"] if t < 780 else s["s2"] and s["a2"] <= t <= s["b2"]):
            return False
        return t < s["jamTutup"] and not (cepat and s["istirahat"] and h.akhir_pagi(t))

    def catat(v):
        nonlocal eq, puncak, dd
        eq += v
        puncak = max(puncak, eq)
        dd = max(dd, (puncak - eq) / puncak)

    for x, h in enumerate(hari):
        awal, beli, beruntun, libur, keluar_di, nilai, order = eq, 0, 0, False, None, 0, None

        def lepas(i, harga, slip, sebab):
            nonlocal P, beruntun, libur, keluar_di, nilai
            jadi = max(harga - slip * h.f, h.bawah)
            laba = P["q"] * (jadi * (1 - fj) - P["b"] * (1 + fb))
            trx.append([P["i"], i, P["b"], jadi, P["q"], sebab, laba])
            catat(laba)
            nilai += jadi * P["q"]
            beruntun, keluar_di, P = (0 if laba > 0 else beruntun + 1), i, None
            if (s["rugiHari"] > 0 and awal - eq >= s["rugiHari"] / 100 * awal) or (s["rentet"] > 0 and beruntun >= s["rentet"]):
                libur = True

        for z, i in enumerate(h.idx):
            _, t, o, hi, lo, c, _ = B[i]
            macet, terakhir = hi <= h.bawah, z == len(h.idx) - 1
            if P and P["i"] != i:
                semalam = P["hari"] != x
                if semalam and z == 0 and not P["macet"] and o >= P["tp"] + (P["f"] if s["tembus"] else 0):
                    lepas(i, o, 0, "target")
                else:
                    sebab = None
                    if P["macet"]:
                        sebab = "arb"
                    elif o <= P["sl"]:
                        sebab = "trailing" if P["geser"] else "stop"
                    elif semalam:
                        sebab = "pagi" if t >= s["jamPagi"] else None
                    elif not inap:
                        if t >= s["jamTutup"]:
                            sebab = "tutup"
                        elif cepat and s["istirahat"] and ((t < 780) != (P["t"] < 780) or h.akhir_pagi(t)):
                            sebab = "istirahat"
                        elif cepat and h.menit(t) - h.menit(P["t"]) >= s["tahan"]:
                            sebab = "waktu"
                    if sebab and macet:
                        P["macet"] = True
                    elif sebab:
                        lepas(i, o, s["selip"], sebab)
            if P is None and order is not None:
                umur = i - order
                hidup = umur <= (s["antreBar"] if bid else 1) and (True if inap and umur > 1 else jam_boleh(h, i, z))
                if not hidup or libur or beli >= s["maksHari"]:
                    lewat["antre"] += bid
                    order = None
                else:
                    harga = B[order][5]
                    pasar = min(o + s["selip"] * h.f, h.atas)
                    menunggu = bid and o >= harga
                    b = harga if menunggu else min(pasar, harga) if bid else pasar
                    if not menunggu or lo <= harga - (h.f if s["tembus"] else 0):
                        order = None
                        if s["satuan"] == "tick":
                            sl, tp = b - s["sl"] * h.f, b + s["tp"] * h.f
                        else:
                            sl, tp = min(bawahkan(b * (1 - s["sl"] / 100), h.f), b - h.f), max(ataskan(b * (1 + s["tp"] / 100), h.f), b + h.f)
                        risiko = b * (1 + fb) - max(sl - s["selip"] * h.f, 0) * (1 - fj)
                        bisa = min(eq * s["risiko"] / 100 / risiko, eq * s["porsi"] / 100 / (b * (1 + fb))) / 100
                        ramai = (sum(B[k][6] for k in range(i - 20, i)) / 20 if i >= 20 else 0) * s["bagian"] / 100 / 100 if s["bagian"] > 0 else math.inf
                        lot = math.floor(min(bisa, ramai) + E)
                        if (harga if bid else o) >= h.atas or (not inap and tp > h.atas):
                            lewat["ara"] += 1
                        elif lot < 1:
                            lewat["volume" if ramai < 1 else "modal"] += 1
                        else:
                            P = dict(i=i, hari=x, t=t, b=b, sl=sl, tp=tp, q=lot * 100, f=h.f, top=b, geser=False, macet=False, telat=menunggu)
                            beli, nilai = beli + 1, nilai + b * lot * 100
            if P and not P["macet"]:
                kena = not (P["telat"] and P["i"] == i) and hi >= P["tp"] + (P["f"] if s["tembus"] else 0)
                if lo <= P["sl"]:
                    if macet:
                        P["macet"] = True
                    else:
                        lepas(i, min(o, P["sl"]), s["selip"], "trailing" if P["geser"] else "stop")
                elif kena:
                    lepas(i, P["tp"], 0, "target")
            if P and terakhir and not (inap and P["hari"] == x and not P["macet"]):
                if macet:
                    P["macet"] = True
                else:
                    lepas(i, c, s["selip"], "arb" if P["macet"] else "pagi" if P["hari"] != x else "tutup")
            if P and s["trail"] > 0:
                P["top"] = max(P["top"], hi)
                baru = P["top"] - s["trail"] * h.f if s["satuan"] == "tick" else bawahkan(P["top"] * (1 - s["trail"] / 100), h.f)
                if baru > P["sl"]:
                    P["sl"], P["geser"] = baru, True
            if P is None and order is None and i in sig and not terakhir and (keluar_di is None or i - keluar_di >= s["jeda"]):
                if jam_boleh(h, h.idx[z + 1], z + 1) and not (inap and x == len(hari) - 1):
                    order = i
        if s["meterai"] and nilai > 10_000_000:
            meterai += 10_000
            catat(-10_000)
    if P:  # data habis saat masih terkunci ARB: dinilai di harga terakhir tanpa slippage
        j = B[-1][5]
        laba = P["q"] * (j * (1 - fj) - P["b"] * (1 + fb))
        trx.append([P["i"], len(B) - 1, P["b"], j, P["q"], "arb", laba])
        eq += laba
    return trx, eq, meterai, dd * 100, lewat, P is not None


def bagi(modal, posisi, kas, fee, harga):
    """jatah sama rata dibulatkan turun, lalu sisa pembulatannya menambah lot pada saham yang nilainya paling kecil"""
    boleh = modal * (100 - kas) / 100
    jatah, satu = boleh / posisi, [100 * p * (1 + fee / 100) for p in harga]
    lot = [int((jatah / b) + E) for b in satu]
    while True:
        bisa = [i for i, b in enumerate(satu) if sum(n * c for n, c in zip(lot, satu)) + b <= len(harga) * jatah + 1e-6 and (lot[i] + 1) * b <= 1.25 * jatah + 1e-6]
        if not bisa:
            return lot, modal - sum(n * c for n, c in zip(lot, satu))
        lot[min(bisa, key=lambda i: (lot[i] * satu[i], i))] += 1


def undian(biji):
    """pembangkit angka acak yang sama dengan mesin (mulberry32), supaya undiannya bisa dicocokkan"""
    a, B32 = biji, 0xFFFFFFFF
    while True:
        a = (a + 0x6D2B79F5) & B32
        t = ((a ^ (a >> 15)) * (1 | a)) & B32
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & B32)) & B32) ^ t
        yield (t ^ (t >> 14)) / 4294967296


def kira(k, hari):
    """tiap hari membeli beberapa kandidat acak dan menjualnya besok; meterai dihitung dari putaran per hari"""
    R, hasil, dalam = undian(k["biji"]), [], []
    for _ in range(k["kali"]):
        kas, puncak, turun, jualan = k["modal"], k["modal"], 0, 0
        daftar = [hari[int(next(R) * len(hari))] for _ in hari]
        for _ in range(k["panjang"]):
            calon, pilih = list(daftar[int(next(R) * len(hari))]), []
            for i in range(min(k["posisi"], len(calon))):
                j = i + int(next(R) * (len(calon) - i))
                calon[i], calon[j] = calon[j], calon[i]
                pilih.append(calon[i])
            beli = [p + k["masuk"] * f for p, f, _ in pilih]
            lot, _ = bagi(kas, k["posisi"], k["kas"], 0.15, beli)
            jual = [max(0, p * (1 + g / 100) - k["keluar"] * f) for p, f, g in pilih]
            belanja = sum(100 * n * b for n, b in zip(lot, beli))
            if k["meterai"] and jualan + belanja > 10_000_000:
                kas -= 10_000
            jualan = sum(100 * n * j for n, j in zip(lot, jual))
            kas += jualan * 0.9975 - belanja * 1.0015
            puncak = max(puncak, kas)
            turun = max(turun, 1 - kas / puncak)
        if k["meterai"] and jualan > 10_000_000:  # hari terakhir hanya menjual
            kas -= 10_000
            turun = max(turun, 1 - kas / puncak)
        hasil.append(kas - k["modal"])
        dalam.append(turun * 100)
    hasil.sort(), dalam.sort()
    q = lambda a, x: a[int(x * len(a))]
    return dict(p5=q(hasil, 0.05), p25=q(hasil, 0.25), tengah=q(hasil, 0.5), p75=q(hasil, 0.75), p95=q(hasil, 0.95), rugi=100 * sum(x < 0 for x in hasil) / len(hasil), dd=q(dalam, 0.5), dd95=q(dalam, 0.95), turun10=100 * sum(x >= 10 for x in dalam) / len(dalam))


hari, simpan, beda, total, sebab, per = [susun(D) for D in X["data"]], {}, 0, 0, Counter(), Counter()
for n, k in enumerate(X["kasus"]):
    D, h, s = X["data"][k["x"]], hari[k["x"]], k["s"]
    kunci = (k["x"], s["strategi"], tuple(sorted(k["par"].items())), s["atasVwap"], s["saringNaik"] and (s["naikMin"], s["naikMaks"]))
    if kunci not in simpan:
        simpan[kunci] = sinyal(D, h, s, k["par"])
    T, eq, mt, dd, lewat, sisa = jalan_sore(D, h, s, k["par"], simpan[kunci]) if s["strategi"] == "sore" else jalan(D, h, s, simpan[kunci])
    total += len(T)
    sebab.update(t[5] for t in T)
    per[s["strategi"]] += len(T)
    masalah = []
    if len(T) != len(k["trx"]):
        masalah.append(f"jumlah transaksi {len(T)} dan {len(k['trx'])}")
    for a, b in zip(T, k["trx"]):
        if a[0] != b[0] or a[1] != b[1] or abs(a[2] - b[2]) > E or abs(a[3] - b[3]) > E or a[4] != b[4] or a[5] != b[5] or abs(a[6] - b[6]) > 1e-3:
            masalah.append(f"transaksi berbeda: py {a} js {b}")
            break
    if abs(eq - k["eq"]) > 1e-2:
        masalah.append(f"modal akhir {eq} dan {k['eq']}")
    if mt != k["meterai"]:
        masalah.append(f"meterai {mt} dan {k['meterai']}")
    if not sisa and abs(dd - k["dd"]) > 1e-6:
        masalah.append(f"penurunan {dd} dan {k['dd']}")
    if dict(lewat) != k["lewat"]:
        masalah.append(f"sinyal dilewati {dict(lewat)} dan {k['lewat']}")
    if masalah:
        beda += 1
        if beda <= 6:
            print("BEDA kasus", n, "data", k["x"], s["strategi"], s["caraBeli"], "|", "; ".join(masalah[:2]))
for b in X["bagi"]:
    lot, sisa = bagi(*b["s"], b["harga"])
    if lot != b["lot"] or abs(sisa - b["sisa"]) > 1e-4:
        beda += 1
        print("BEDA pembagian dana", b, lot, sisa)
for k in X["kira"]:
    a = kira(k, X["riset"][k["era"]])
    if any(abs(a[x] - k["hasil"][x]) > 1e-3 for x in a):
        beda += 1
        print("BEDA perkiraan", k, a)
print(f"{len(X['bagi'])} pembagian dana dan {len(X['kira'])} perkiraan dicocokkan")
print(f"{len(X['kasus'])} setelan, {total} transaksi, setelan yang berbeda: {beda}")
print("cara keluar:", dict(sebab))
print("per strategi:", dict(per))
sys.exit(1 if beda else 0)
