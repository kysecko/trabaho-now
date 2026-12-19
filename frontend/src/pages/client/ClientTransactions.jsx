
import React, { useMemo, useState } from "react";
import {
  WalletIcon,
  LockClosedIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";

import { useAuth } from "../../context/AuthContext";

// ==========================================
// CREDIT PACKAGES
// ==========================================

const PACKAGES = [
  {
    id: 1,
    name: "Starter",
    credits: 50,
    price: 100,
    perCredit: 2,
  },
  {
    id: 2,
    name: "Standard",
    credits: 150,
    price: 250,
    perCredit: 250 / 150,
  },
  {
    id: 3,
    name: "Premium",
    credits: 350,
    price: 500,
    perCredit: 500 / 350,
  },
];

// ==========================================
// TRANSACTION TABS
// ==========================================

const TABS = [
  { key: "all", label: "All Transactions" },
  { key: "purchase", label: "Purchases" },
  { key: "hiring", label: "Hiring" },
];

// ==========================================
// TRANSACTION STYLES
// ==========================================

const TYPE_STYLES = {
  Purchase: "bg-emerald-100 text-emerald-700",
  Deduction: "bg-red-100 text-red-700",
  Refund: "bg-blue-100 text-blue-700",
};

const STATUS_STYLES = {
  Completed: "text-emerald-600",
  Pending: "text-amber-600",
  Failed: "text-red-600",
};

// ==========================================
// MOCK TRANSACTION DATA
// ==========================================

const MOCK_TRANSACTIONS = [
  {
    id: 1,
    date: "Oct 24, 2026",
    type: "Deduction",
    description: "Hired Mang Benny (Plumbing)",
    paymentStatus: "Completed",
    credits: -50,
    balance: 90,
    receipt: null,
  },
  {
    id: 2,
    date: "Oct 20, 2026",
    type: "Deduction",
    description: "Hired Mang Rolan (Aircon)",
    paymentStatus: "Completed",
    credits: -80,
    balance: 140,
    receipt: null,
  },
  {
    id: 3,
    date: "Oct 18, 2026",
    type: "Purchase",
    description: "Top-up via GCash",
    paymentStatus: "Completed",
    credits: 150,
    balance: 220,
    receipt: null,
  },
  {
    id: 4,
    date: "Oct 15, 2026",
    type: "Deduction",
    description: "Hired Kuya Jun (Carpentry)",
    paymentStatus: "Completed",
    credits: -120,
    balance: 70,
    receipt: null,
  },
];

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function ClientTransactions() {
  const { user } = useAuth();

  const [tab, setTab] = useState("all");

  // Verification check
  const isVerified =
    user?.verification_status === "approved" ||
    user?.is_verified === true;

  // Mock available credits
  const availableCredits = 140;

  // Filter transactions
  const filtered = useMemo(() => {
    if (tab === "purchase") {
      return MOCK_TRANSACTIONS.filter(
        (transaction) => transaction.type === "Purchase"
      );
    }

    if (tab === "hiring") {
      return MOCK_TRANSACTIONS.filter(
        (transaction) => transaction.type === "Deduction"
      );
    }

    return MOCK_TRANSACTIONS;
  }, [tab]);

  // ==========================================
  // LOCKED STATE - UNVERIFIED USERS
  // ==========================================

  if (!isVerified) {
    return (
      <main className="w-full space-y-6 pb-10">

        <div>
          <h1 className="text-2xl font-bold text-navy">
            Credits and payment history
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Use credits to send requests. Pay workers directly.
          </p>
        </div>

        {/* Locked Credits Card */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-gray-800 to-gray-900 p-8 text-white shadow-xl">

          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/5 blur-2xl" />

          <p className="mb-1 text-sm font-medium text-gray-400">
            Available Credits
          </p>

          <h2 className="select-none text-4xl font-extrabold tracking-tight blur-sm">
            1,250 Credits
          </h2>

          <div className="mt-8 flex w-fit items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur-md">

            <LockClosedIcon className="h-4 w-4" />

            Locked

          </div>
        </div>

        {/* Verification Lock */}
        <VerificationLock
          title="Credits & History"
          Icon={WalletIcon}
          description="To ensure secure transactions and prevent fraud, you must verify your identity before you can top-up your credits, hire workers, or view your usage history."
        />

      </main>
    );
  }

  // ==========================================
  // VERIFIED STATE
  // ==========================================

  return (
    <main className="w-full space-y-6 pb-10">

      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-bold text-navy">
          Credits and payment history
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Use credits to send requests. Pay workers directly.
        </p>
      </div>

      {/* AVAILABLE CREDITS */}
      <div className="rounded-2xl bg-[#0f1e36] px-6 py-5 text-white shadow-sm">

        <p className="text-sm font-medium text-white/70">
          Available Credits
        </p>

        <p className="mt-1 text-3xl font-extrabold tracking-tight">
          {availableCredits}

          <span className="ml-1.5 text-lg font-medium text-white/70">
            Credits
          </span>
        </p>

      </div>

      {/* CREDIT PACKAGES */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        {PACKAGES.map((pkg) => (

          <div
            key={pkg.id}
            className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
          >

            <p className="text-sm font-semibold text-navy">
              {pkg.name}
            </p>

            <p className="mt-2 text-3xl font-extrabold text-primary">
              {pkg.credits}

              <span className="ml-1 text-sm font-medium text-gray-500">
                credits
              </span>
            </p>

            <p className="mt-1 text-lg font-bold text-navy">
              ₱{pkg.price}
            </p>

            <p className="text-xs text-gray-400">
              ≈ ₱{pkg.perCredit.toFixed(2)} / credit
            </p>

            <button
              type="button"
              className="mt-4 w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              Buy {pkg.name}
            </button>

          </div>

        ))}

      </div>

      {/* TRANSACTION HISTORY */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">

        {/* HISTORY HEADER */}
        <div className="border-b border-gray-100 px-5 pt-5">

          <h2 className="text-base font-bold text-navy">
            Transaction history
          </h2>

          {/* TABS */}
          <div className="mt-4 flex flex-wrap gap-6">

            {TABS.map((t) => (

              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition ${
                  tab === t.key
                    ? "border-primary text-primary"
                    : "border-transparent text-gray-500 hover:text-navy"
                }`}
              >
                {t.label}
              </button>

            ))}

          </div>

        </div>

        {/* TRANSACTION TABLE */}
        <div className="overflow-x-auto">

          <table className="w-full min-w-[720px] text-left text-sm">

            <thead>

              <tr className="border-b border-gray-100 bg-gray-50/60 text-xs font-semibold uppercase tracking-wide text-gray-400">

                <th className="px-5 py-3">
                  Date
                </th>

                <th className="px-5 py-3">
                  Type
                </th>

                <th className="px-5 py-3">
                  Description
                </th>

                <th className="px-5 py-3">
                  Payment status
                </th>

                <th className="px-5 py-3 text-right">
                  Credits
                </th>

                <th className="px-5 py-3 text-right">
                  Balance
                </th>

                <th className="px-5 py-3 text-right">
                  Receipt
                </th>

              </tr>

            </thead>

            <tbody className="divide-y divide-gray-100">

              {filtered.length === 0 ? (

                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-sm text-gray-500"
                  >
                    No transactions found.
                  </td>
                </tr>

              ) : (

                filtered.map((tx) => (

                  <tr
                    key={tx.id}
                    className="hover:bg-gray-50/50"
                  >

                    {/* DATE */}
                    <td className="whitespace-nowrap px-5 py-3.5 text-gray-600">
                      {tx.date}
                    </td>

                    {/* TYPE */}
                    <td className="px-5 py-3.5">

                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
                          TYPE_STYLES[tx.type] ??
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {tx.type}
                      </span>

                    </td>

                    {/* DESCRIPTION */}
                    <td className="max-w-xs truncate px-5 py-3.5 text-navy">
                      {tx.description}
                    </td>

                    {/* PAYMENT STATUS */}
                    <td className="px-5 py-3.5">

                      <span
                        className={`text-xs font-medium ${
                          STATUS_STYLES[tx.paymentStatus] ??
                          "text-gray-500"
                        }`}
                      >
                        {tx.paymentStatus}
                      </span>

                    </td>

                    {/* CREDITS */}
                    <td
                      className={`whitespace-nowrap px-5 py-3.5 text-right font-semibold ${
                        tx.credits > 0
                          ? "text-emerald-600"
                          : "text-gray-700"
                      }`}
                    >
                      {tx.credits > 0
                        ? `+${tx.credits}`
                        : tx.credits}
                    </td>

                    {/* BALANCE */}
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-medium text-navy">
                      {tx.balance}
                    </td>

                    {/* RECEIPT */}
                    <td className="px-5 py-3.5 text-right">

                      {tx.receipt ? (

                        <button
                          type="button"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >

                          <DocumentTextIcon className="h-3.5 w-3.5" />

                          View

                        </button>

                      ) : (

                        <span className="text-gray-300">
                          —
                        </span>

                      )}

                    </td>

                  </tr>

                ))

              )}

            </tbody>

          </table>

        </div>

      </div>

    </main>
  );
}
