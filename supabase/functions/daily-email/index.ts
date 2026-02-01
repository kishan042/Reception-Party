// Supabase Edge Function: Daily Email Summary
// Sends daily summary of all changes to admin email

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const ADMIN_EMAIL = Deno.env.get("ADMIN_EMAIL") || "kishankoriya7@gmail.com";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

interface ActivityLog {
  id: string;
  table_name: string;
  record_id: string;
  action: string;
  changes: any;
  created_at: string;
  email_sent: boolean;
}

serve(async (req) => {
  try {
    // Initialize Supabase client with service role key
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Get today's date (start of day)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayISO = today.toISOString();

    // Get tomorrow's date (end of today)
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowISO = tomorrow.toISOString();

    // Query activity_log for today's changes that haven't been emailed
    const { data: activities, error } = await supabase
      .from("activity_log")
      .select("*")
      .gte("created_at", todayISO)
      .lt("created_at", tomorrowISO)
      .eq("email_sent", false)
      .order("created_at", { ascending: true });

    if (error) {
      throw error;
    }

    // If no activities, send a simple message
    if (!activities || activities.length === 0) {
      const emailBody = `
        <html>
          <body style="font-family: Arial, sans-serif; padding: 20px;">
            <h2>Daily Activity Summary - ${today.toLocaleDateString()}</h2>
            <p>No changes were made today.</p>
          </body>
        </html>
      `;

      await sendEmail("Daily Activity Summary", emailBody);
      return new Response(JSON.stringify({ message: "Email sent (no activities)" }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    // Group activities by table and action
    const grouped: Record<string, Record<string, ActivityLog[]>> = {};
    activities.forEach((activity) => {
      if (!grouped[activity.table_name]) {
        grouped[activity.table_name] = {};
      }
      if (!grouped[activity.table_name][activity.action]) {
        grouped[activity.table_name][activity.action] = [];
      }
      grouped[activity.table_name][activity.action].push(activity);
    });

    // Generate HTML table
    let htmlTable = `
      <table border="1" cellpadding="10" cellspacing="0" style="border-collapse: collapse; width: 100%; margin: 20px 0;">
        <thead>
          <tr style="background-color: #E8D5C4;">
            <th>Time</th>
            <th>Table</th>
            <th>Action</th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
    `;

    activities.forEach((activity) => {
      const time = new Date(activity.created_at).toLocaleString();
      const changes = activity.changes || {};
      
      let details = "";
      if (activity.action === "insert") {
        details = JSON.stringify(changes.new || {}, null, 2);
      } else if (activity.action === "update") {
        details = `<strong>Before:</strong><br><pre>${JSON.stringify(changes.old || {}, null, 2)}</pre><br><strong>After:</strong><br><pre>${JSON.stringify(changes.new || {}, null, 2)}</pre>`;
      } else if (activity.action === "delete") {
        details = JSON.stringify(changes.old || {}, null, 2);
      }

      htmlTable += `
        <tr>
          <td>${time}</td>
          <td>${activity.table_name}</td>
          <td>${activity.action}</td>
          <td><pre style="white-space: pre-wrap; font-size: 12px;">${details}</pre></td>
        </tr>
      `;
    });

    htmlTable += `
        </tbody>
      </table>
    `;

    // Generate summary counts
    const summary = {
      total: activities.length,
      byTable: Object.keys(grouped).reduce((acc, table) => {
        acc[table] = Object.keys(grouped[table]).reduce((sum, action) => {
          return sum + grouped[table][action].length;
        }, 0);
        return acc;
      }, {} as Record<string, number>),
      byAction: activities.reduce((acc, activity) => {
        acc[activity.action] = (acc[activity.action] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
    };

    // Create email body
    const emailBody = `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h2 { color: #3D2817; }
            .summary { background-color: #F5E6D3; padding: 15px; border-radius: 8px; margin: 20px 0; }
            .summary-item { margin: 5px 0; }
            table { border-collapse: collapse; width: 100%; margin: 20px 0; }
            th { background-color: #E8D5C4; padding: 10px; text-align: left; }
            td { padding: 10px; border: 1px solid #ddd; }
            pre { white-space: pre-wrap; font-size: 12px; }
          </style>
        </head>
        <body>
          <h2>Daily Activity Summary - ${today.toLocaleDateString()}</h2>
          
          <div class="summary">
            <h3>Summary</h3>
            <div class="summary-item"><strong>Total Changes:</strong> ${summary.total}</div>
            <div class="summary-item"><strong>By Table:</strong> ${Object.entries(summary.byTable).map(([table, count]) => `${table}: ${count}`).join(", ")}</div>
            <div class="summary-item"><strong>By Action:</strong> ${Object.entries(summary.byAction).map(([action, count]) => `${action}: ${count}`).join(", ")}</div>
          </div>

          <h3>Detailed Changes</h3>
          ${htmlTable}

          <p style="margin-top: 30px; color: #5C4A37; font-size: 12px;">
            This is an automated daily summary. If the website or database fails, this email serves as a backup record.
          </p>
        </body>
      </html>
    `;

    // Send email
    await sendEmail("Daily Activity Summary - Wedding Reception", emailBody);

    // Mark all activities as email_sent
    const activityIds = activities.map((a) => a.id);
    const { error: updateError } = await supabase
      .from("activity_log")
      .update({ email_sent: true })
      .in("id", activityIds);

    if (updateError) {
      console.error("Error updating email_sent status:", updateError);
    }

    return new Response(
      JSON.stringify({
        message: "Email sent successfully",
        activitiesCount: activities.length,
      }),
      {
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
});

async function sendEmail(subject: string, htmlBody: string) {
  if (!RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY not configured");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: "Wedding Reception <noreply@resend.dev>", // Update with your verified domain
      to: [ADMIN_EMAIL],
      subject: subject,
      html: htmlBody,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Resend API error: ${error}`);
  }

  return await response.json();
}
