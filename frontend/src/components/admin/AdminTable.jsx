export default function AdminTable({ columns, rows, loading = false, emptyMessage = 'No hay datos para mostrar.', minWidth = '640px' }) {
  return (
    <div className="overflow-x-auto rounded-card border border-sand-200 bg-white">
      <table className="w-full text-left text-sm" style={{ minWidth }} aria-busy={loading}>
        <thead className="border-b border-sand-200 text-xs uppercase tracking-wider text-graphite-500">
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={column.headerClassName || 'px-5 py-4'}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-sand-100">
          {loading && (
            <tr><td colSpan={columns.length} className="py-10 text-center text-graphite-500"><span role="status">Cargando datos...</span></td></tr>
          )}
          {!loading && rows.length === 0 && (
            <tr><td colSpan={columns.length} className="py-10 text-center text-graphite-500">{emptyMessage}</td></tr>
          )}
          {!loading && rows.map((row, index) => (
            <tr key={row._id || index}>
              {columns.map((column) => (
                <td key={column.key} className={column.className || 'px-5 py-4'}>
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
