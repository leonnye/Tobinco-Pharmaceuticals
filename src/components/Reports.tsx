import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Download, FileText, AlertTriangle, TrendingDown } from 'lucide-react';
import type { ProductWithInventory } from '../types/database';

type ReportType = 'inventory' | 'low-stock' | 'expired';

export function Reports() {
  const [products, setProducts] = useState<ProductWithInventory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<ReportType>('inventory');

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          inventory (*)
        `)
        .order('name', { ascending: true });

      if (error) throw error;
      setProducts(data as unknown as ProductWithInventory[]);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredProducts = () => {
    const today = new Date();

    switch (selectedReport) {
      case 'low-stock':
        return products.filter(
          (p) => (p.inventory?.quantity || 0) <= p.reorder_level
        );
      case 'expired':
        return products.filter((p) => {
          const expiryDate = new Date(p.expiry_date);
          const thirtyDaysFromNow = new Date();
          thirtyDaysFromNow.setDate(today.getDate() + 30);
          return expiryDate < today || (expiryDate >= today && expiryDate <= thirtyDaysFromNow);
        });
      default:
        return products;
    }
  };

  const exportToCSV = () => {
    const filteredProducts = getFilteredProducts();
    const headers = [
      'Product Name',
      'Category',
      'Batch Number',
      'Quantity',
      'Warehouse Location',
      'Unit Price',
      'Reorder Level',
      'Expiry Date',
      'Status',
    ];

    const rows = filteredProducts.map((product) => {
      const today = new Date();
      const expiryDate = new Date(product.expiry_date);
      const quantity = product.inventory?.quantity || 0;

      let status = 'Good';
      if (expiryDate < today) {
        status = 'Expired';
      } else if (quantity === 0) {
        status = 'Out of Stock';
      } else if (quantity <= product.reorder_level) {
        status = 'Low Stock';
      }

      return [
        product.name,
        product.category,
        product.batch_number,
        quantity,
        product.inventory?.warehouse_location || 'N/A',
        product.unit_price,
        product.reorder_level,
        product.expiry_date,
        status,
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `${selectedReport}-report-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredProducts = getFilteredProducts();

  const reportTypes = [
    {
      type: 'inventory' as const,
      label: 'Inventory Summary',
      icon: FileText,
      description: 'Complete list of all products and stock levels',
    },
    {
      type: 'low-stock' as const,
      label: 'Low Stock Report',
      icon: TrendingDown,
      description: 'Products at or below reorder level',
    },
    {
      type: 'expired' as const,
      label: 'Expiry Report',
      icon: AlertTriangle,
      description: 'Expired and expiring products',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading reports...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <button
          onClick={exportToCSV}
          disabled={filteredProducts.length === 0}
          className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download className="w-4 h-4 mr-2" />
          Export to CSV
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {reportTypes.map((report) => {
          const Icon = report.icon;
          return (
            <button
              key={report.type}
              onClick={() => setSelectedReport(report.type)}
              className={`p-4 rounded-lg border-2 text-left transition ${
                selectedReport === report.type
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-start">
                <Icon className={`w-6 h-6 mr-3 flex-shrink-0 ${
                  selectedReport === report.type ? 'text-blue-600' : 'text-gray-400'
                }`} />
                <div>
                  <h3 className={`font-semibold ${
                    selectedReport === report.type ? 'text-blue-900' : 'text-gray-900'
                  }`}>
                    {report.label}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">{report.description}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            {reportTypes.find((r) => r.type === selectedReport)?.label}
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
          </p>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No products match this report criteria</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Batch
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Quantity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Location
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Expiry Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredProducts.map((product) => {
                  const today = new Date();
                  const expiryDate = new Date(product.expiry_date);
                  const quantity = product.inventory?.quantity || 0;

                  let statusClass = 'bg-green-100 text-green-800';
                  let statusLabel = 'Good';

                  if (expiryDate < today) {
                    statusClass = 'bg-red-100 text-red-800';
                    statusLabel = 'Expired';
                  } else if (quantity === 0) {
                    statusClass = 'bg-red-100 text-red-800';
                    statusLabel = 'Out of Stock';
                  } else if (quantity <= product.reorder_level) {
                    statusClass = 'bg-yellow-100 text-yellow-800';
                    statusLabel = 'Low Stock';
                  }

                  return (
                    <tr key={product.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{product.name}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-700 capitalize">{product.category}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-700">{product.batch_number}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{quantity}</div>
                        <div className="text-xs text-gray-500">Min: {product.reorder_level}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-700">{product.inventory?.warehouse_location || 'N/A'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-700">
                          {new Date(product.expiry_date).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusClass}`}>
                          {statusLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
