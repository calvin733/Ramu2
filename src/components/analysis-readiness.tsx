"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import {
  cashClosing,
  stockClosing,
  type Operations,
} from "@/domain/operations";
import { calculateProfit, type PeriodCost } from "@/domain/profit";
import { formatNumber, formatRange, rupiah } from "@/domain/sales";

const requirements = {
  cash: {
    title: "Kebutuhan data arus kas",
    description:
      "Siapkan saldo awal serta catatan uang masuk dan keluar dengan tanggal transaksi untuk analisis arus kas. Data ini belum tersedia dari impor penjualan.",
  },
  stock: {
    title: "Kebutuhan data stok",
    description:
      "Siapkan nama produk, stok awal, stok masuk dan stok keluar agar ketersediaan bisa dinilai. Data ini belum tersedia dari impor penjualan.",
  },
};

type Topic = keyof typeof requirements | "profit";

function OperationsDetail({
  id,
  topic,
  cost,
  operations: { cash, stock },
}: {
  id: string;
  topic: Topic;
  cost: PeriodCost;
  operations: Operations;
}) {
  const { gross, net } = calculateProfit(cash.incoming, cost);
  const title = { profit: "Laba", cash: "Arus kas", stock: "Stok" }[topic];
  const rows: [string, number | bigint | null, boolean?][] =
    topic === "profit"
      ? [
          ["Penjualan", cash.incoming],
          ["HPP barang terjual", -(cost.cost_of_goods ?? 0)],
          ["Laba kotor", gross, true],
          ["Biaya usaha", -(cost.operating_cost ?? 0)],
          ["Laba bersih", net, true],
        ]
      : [
          ["Saldo awal", cash.opening],
          ["Uang masuk", cash.incoming],
          ...cash.outgoing.map(({ label, value }): [string, number] => [
            label,
            -value,
          ]),
          ["Saldo akhir", cashClosing(cash), true],
        ];
  return (
    <>
      <h2 id={id}>{title}</h2>
      <p>Data contoh · {formatRange(cash.range, true)}</p>
      {topic === "stock" ? (
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Produk ({stock.unit})</th>
              <th scope="col">Awal</th>
              <th scope="col">Masuk</th>
              <th scope="col">Terjual</th>
              <th scope="col">Sisa</th>
            </tr>
          </thead>
          <tbody>
            {stock.items.map((item) => (
              <tr key={item.name}>
                <th scope="row">{item.name}</th>
                <td>{formatNumber(item.opening)}</td>
                <td>{formatNumber(item.incoming)}</td>
                <td>{formatNumber(item.outgoing)}</td>
                <td>
                  <strong>{formatNumber(stockClosing(item))}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <table className="data-table">
          <tbody>
            {rows.map(([label, value, total]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>
                  {value === null ? (
                    "—"
                  ) : total ? (
                    <strong>{rupiah(value)}</strong>
                  ) : value < 0 ? (
                    "−" + rupiah(-value)
                  ) : (
                    rupiah(value)
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

export function AnalysisReadiness({
  sales,
  orders,
  products,
  cost,
  operations,
}: {
  sales: boolean;
  orders: boolean;
  products: boolean;
  cost?: PeriodCost;
  operations?: Operations;
}) {
  const [topic, setTopic] = useState<Topic>("cash");
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const rows = [
    { name: "Penjualan", detail: "Tanggal dan nilai transaksi", ready: sales },
    {
      name: "Pesanan & produk",
      detail: "ID pesanan dan nama produk",
      ready: orders && products,
      status: orders
        ? "Produk belum tersedia"
        : products
          ? "ID pesanan belum tersedia"
          : "Belum tersedia",
    },
  ];

  function show(next: Topic) {
    setTopic(next);
    dialog.current?.showModal();
  }

  const ready = (next: Topic, label: string) => (
    <button
      type="button"
      className="readiness-action ready"
      aria-label={"Siap. Lihat data " + label}
      onClick={() => show(next)}
    >
      ✓ Siap · Lihat →
    </button>
  );

  return (
    <section aria-labelledby="readiness-title">
      <h2 id="readiness-title">Kesiapan analisis</h2>
      <p className="readiness-hint">
        {operations
          ? "Semua data contoh sudah lengkap. Buka rinciannya untuk melihat isinya."
          : "Data tambahan ini opsional. Lengkapi sesuai analisis yang Anda perlukan."}
      </p>
      <dl className="readiness-list">
        {rows.map((row) => (
          <div key={row.name}>
            <dt>{row.name}</dt>
            <dd>{row.detail}</dd>
            <dd className={row.ready ? "ready" : undefined}>
              {row.ready
                ? "✓ Siap"
                : "status" in row
                  ? row.status
                  : "Belum tersedia"}
            </dd>
          </div>
        ))}
        <div>
          <dt>Laba</dt>
          <dd>Biaya produk untuk menghitung laba.</dd>
          <dd>
            {cost ? (
              ready("profit", "laba")
            ) : (
              <Link href="/sumber-data/biaya">Lihat kebutuhan biaya →</Link>
            )}
          </dd>
        </div>
        <div>
          <dt>Uang & kas</dt>
          <dd>
            Catatan uang masuk, uang keluar, dan saldo awal untuk arus kas.
          </dd>
          <dd>
            {operations ? (
              ready("cash", "arus kas")
            ) : (
              <button
                type="button"
                className="readiness-action"
                onClick={() => show("cash")}
              >
                Lihat kebutuhan arus kas →
              </button>
            )}
          </dd>
        </div>
        <div>
          <dt>Stok</dt>
          <dd>Catatan jumlah persediaan untuk melihat stok.</dd>
          <dd>
            {operations ? (
              ready("stock", "stok")
            ) : (
              <button
                type="button"
                className="readiness-action"
                onClick={() => show("stock")}
              >
                Lihat kebutuhan persediaan →
              </button>
            )}
          </dd>
        </div>
      </dl>
      <p className="readiness-caption">
        RAMU hanya meminta konfirmasi untuk kolom relevan yang masih ambigu.
      </p>
      <dialog
        ref={dialog}
        className="calculation-dialog readiness-dialog"
        aria-labelledby={id}
      >
        {operations && cost ? (
          <OperationsDetail
            id={id}
            topic={topic}
            cost={cost}
            operations={operations}
          />
        ) : (
          topic !== "profit" && (
            <>
              <h2 id={id}>{requirements[topic].title}</h2>
              <p>{requirements[topic].description}</p>
            </>
          )
        )}
        <button
          type="button"
          className="button outline"
          onClick={() => dialog.current?.close()}
        >
          Tutup
        </button>
      </dialog>
    </section>
  );
}
