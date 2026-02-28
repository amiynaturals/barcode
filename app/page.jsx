'use client';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-center mb-12 text-gray-800">Amiy Inventory</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <a
            href="/inventory-in"
            className="bg-green-500 hover:bg-green-600 text-white text-2xl font-bold py-16 px-8 rounded-lg shadow-lg text-center transition-all transform hover:scale-105"
          >
            ➕ Add Products In
          </a>

          <a
            href="/inventory-out"
            className="bg-red-500 hover:bg-red-600 text-white text-2xl font-bold py-16 px-8 rounded-lg shadow-lg text-center transition-all transform hover:scale-105"
          >
            ➖ Ship Products Out
          </a>

          <a
            href="/returns"
            className="bg-blue-500 hover:bg-blue-600 text-white text-xl font-semibold py-12 px-8 rounded-lg shadow-lg text-center transition-all transform hover:scale-105"
          >
            🔄 Process Returns
          </a>

          <a
            href="/ledger"
            className="bg-gray-600 hover:bg-gray-700 text-white text-xl font-semibold py-12 px-8 rounded-lg shadow-lg text-center transition-all transform hover:scale-105"
          >
            📊 View Ledger
          </a>
        </div>
      </div>
    </div>
  );
}
