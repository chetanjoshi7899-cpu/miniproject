import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../services/api';

export async function downloadServerCsv(resource) {
  const response = await api.get(`/admin/export/${resource}`, {
    responseType: 'blob',
  });
  const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `civiclens-${resource}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportComplaintsPdf(complaints = [], summary = {}) {
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFontSize(16);
  doc.setTextColor(16, 42, 67);
  doc.text('CivicLens – Municipal Complaints Report', 14, 16);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Generated: ${new Date().toLocaleString()} | Total: ${summary.total ?? complaints.length} | Pending: ${summary.pending ?? '-'} | In Progress: ${summary.inProgress ?? '-'} | Resolved: ${summary.resolved ?? '-'}`,
    14,
    23
  );

  autoTable(doc, {
    startY: 28,
    head: [['ID', 'Title', 'Category', 'Status', 'Priority', 'Department', 'Upvotes', 'Date']],
    body: complaints.map((c) => [
      c.complaintId,
      (c.title || '').slice(0, 48),
      c.category,
      c.status,
      c.priority,
      c.assignedDepartment?.name || 'Unassigned',
      String(c.upvoteCount || 0),
      new Date(c.createdAt).toLocaleDateString(),
    ]),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [16, 42, 67], textColor: 255 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  doc.save(`civiclens-complaints-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportUsersPdf(users = []) {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.setTextColor(16, 42, 67);
  doc.text('CivicLens – Registered Users Directory', 14, 16);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated: ${new Date().toLocaleString()} | Total Users: ${users.length}`, 14, 23);

  autoTable(doc, {
    startY: 28,
    head: [['Name', 'Email', 'Role', 'Status', 'Complaints', 'Joined']],
    body: users.map((u) => [
      u.name,
      u.email,
      u.role.toUpperCase(),
      u.isActive ? 'Active' : 'Blocked',
      String(u.complaintsCount ?? 0),
      new Date(u.createdAt).toLocaleDateString(),
    ]),
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [13, 148, 136], textColor: 255 },
  });

  doc.save(`civiclens-users-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
