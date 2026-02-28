import { NextResponse } from 'next/server';
import { getDailyLedger } from '@/lib/database';
import { PRODUCTS } from '@/lib/products';
import { format } from 'date-fns';
import { sendEmail } from '@/lib/email';

export async function POST(request) {
  try {
    const body = await request.json();
    const date = body?.date;
    const reportDate = date || format(new Date(), 'yyyy-MM-dd');

    // Get ledger data
    const ledgerData = await getDailyLedger(reportDate);

    if (ledgerData.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No data for this date',
      });
    }

    // Format email content
    const productRows = ledgerData.map((entry) => {
      const product = PRODUCTS.find((p) => p.sku === entry.product_sku);
      const netChange = entry.inventory_in - entry.inventory_out + entry.returns;
      return `
        <tr>
          <td>${product?.displayName || entry.product_sku}</td>
          <td style="text-align: right;">${entry.inventory_in}</td>
          <td style="text-align: right;">${entry.inventory_out}</td>
          <td style="text-align: right;">${entry.returns}</td>
          <td style="text-align: right;">${netChange}</td>
        </tr>
      `;
    }).join('');

    const totals = ledgerData.reduce(
      (acc, entry) => ({
        inventoryIn: acc.inventoryIn + entry.inventory_in,
        inventoryOut: acc.inventoryOut + entry.inventory_out,
        returns: acc.returns + entry.returns,
      }),
      { inventoryIn: 0, inventoryOut: 0, returns: 0 }
    );

    const totalNetChange = totals.inventoryIn - totals.inventoryOut + totals.returns;

    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; }
            table { border-collapse: collapse; width: 100%; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
          </style>
        </head>
        <body>
          <h2>Daily Inventory Report - ${reportDate}</h2>
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th style="text-align: right;">Inventory In</th>
                <th style="text-align: right;">Inventory Out</th>
                <th style="text-align: right;">Returns</th>
                <th style="text-align: right;">Net Change</th>
              </tr>
            </thead>
            <tbody>
              ${productRows}
            </tbody>
            <tfoot>
              <tr style="font-weight: bold;">
                <td>Total</td>
                <td style="text-align: right;">${totals.inventoryIn}</td>
                <td style="text-align: right;">${totals.inventoryOut}</td>
                <td style="text-align: right;">${totals.returns}</td>
                <td style="text-align: right;">${totalNetChange}</td>
              </tr>
            </tfoot>
          </table>
        </body>
      </html>
    `;

    // Get admin email(s) from environment
    // Support both single email and comma-separated list
    const adminEmailEnv = process.env.ADMIN_EMAIL || process.env.ADMIN_EMAILS || 'admin@amiynaturals.com';
    const adminEmails = adminEmailEnv.includes(',')
      ? adminEmailEnv.split(',').map((email) => email.trim())
      : adminEmailEnv;

    // Send email using Gmail SMTP
    const emailSent = await sendEmail({
      to: adminEmails,
      subject: `Daily Inventory Report - ${reportDate}`,
      html: emailHtml,
    });

    if (!emailSent) {
      throw new Error('Failed to send email');
    }

    return NextResponse.json({
      success: true,
      message: 'Report sent successfully',
    });
  } catch (error) {
    console.error('Error sending daily report:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
