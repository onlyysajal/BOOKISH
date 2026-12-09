import { NextRequest, NextResponse } from 'next/server';

interface BookRequestPayload {
  bookName?: string;
  author?: string;
  language?: string;
  requesterName?: string;
  requesterEmail?: string;
  notes?: string;
  website?: string; // honeypot
}

export async function POST(req: NextRequest) {
  let body: BookRequestPayload;
  try {
    body = (await req.json()) as BookRequestPayload;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  // Silently accept honeypot triggers without forwarding
  if (body.website && body.website.trim().length > 0) {
    return NextResponse.json({
      ok: true,
      requestId: 'req_filtered',
      message: 'Your book request has been received.',
      receivedAt: new Date().toISOString(),
    });
  }

  const bookName = (body.bookName || '').trim().slice(0, 160);
  if (bookName.length < 2) {
    return NextResponse.json(
      { error: 'Please enter the name of the book you would like to request.' },
      { status: 400 }
    );
  }

  const entry = {
    requestId: `BK-${Date.now().toString(36).toUpperCase()}`,
    bookName,
    author: (body.author || '').trim().slice(0, 120) || 'Any / Unknown',
    language: (body.language || '').trim().slice(0, 40) || 'Hindi / English',
    requesterName: (body.requesterName || '').trim().slice(0, 80) || 'Reader',
    requesterEmail: (body.requesterEmail || '').trim().slice(0, 120),
    notes: (body.notes || '').trim().slice(0, 500),
    receivedAt: new Date().toISOString(),
  };

  let forwarded = false;

  // Optional serverless webhook integration (Discord / Slack / Formspree / custom)
  const webhookUrl = process.env.BOOK_REQUEST_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: `📚 **New BHIKMANGA Request (${entry.requestId})**\n**Book:** ${entry.bookName}\n**Author:** ${entry.author}\n**Language:** ${entry.language}\n**Requested By:** ${entry.requesterName}${entry.requesterEmail ? ` (${entry.requesterEmail})` : ''}${entry.notes ? `\n**Notes:** ${entry.notes}` : ''}`,
          ...entry,
        }),
      });
      forwarded = true;
    } catch {
      // Keep graceful serverless response
    }
  }

  // Optional GitHub Issues forwarding if GITHUB_REQUEST_TOKEN is configured
  const ghToken = process.env.GITHUB_REQUEST_TOKEN;
  if (ghToken) {
    try {
      await fetch('https://api.github.com/repos/onlyysajal/BOOKISH/issues', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ghToken}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: `Book Request: ${entry.bookName}`,
          body: [
            `### Requested Book Details`,
            `- **Request ID:** ${entry.requestId}`,
            `- **Book Name:** ${entry.bookName}`,
            `- **Author:** ${entry.author}`,
            `- **Language:** ${entry.language}`,
            `- **Requested By:** ${entry.requesterName}`,
            entry.requesterEmail ? `- **Email:** ${entry.requesterEmail}` : null,
            entry.notes ? `- **Notes:** ${entry.notes}` : null,
            `- **Submitted At:** ${entry.receivedAt}`,
          ]
            .filter(Boolean)
            .join('\n'),
          labels: ['book-request'],
        }),
      });
      forwarded = true;
    } catch {
      // Keep graceful serverless response
    }
  }

  return NextResponse.json(
    {
      ok: true,
      forwarded,
      ...entry,
      message: `Thank you! "${entry.bookName}" has been added to our curation queue.`,
    },
    { status: 201 }
  );
}
