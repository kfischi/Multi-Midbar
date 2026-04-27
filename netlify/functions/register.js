const TRACK_LABELS = {
  vendor: 'דוכן מכירה',
  attraction: 'אטרקציה',
  guest: 'אורח'
};

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  let payload;
  try {
    payload = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  const name = (payload.name || '').trim();
  const phone = (payload.phone || '').trim();
  const email = (payload.email || '').trim();
  const track = (payload.track || '').trim();
  const business = (payload.business || '').trim();
  const guests = payload.guests;
  const notes = (payload.notes || '').trim();

  if (!name || !phone) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Missing required fields' }) };
  }

  const baseId = process.env.AIRTABLE_BASE_ID;
  const tableName = process.env.AIRTABLE_TABLE_NAME || 'Registrations';
  const token = process.env.AIRTABLE_TOKEN;

  if (!baseId || !token) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Server not configured' }) };
  }

  const fields = {
    Name: name,
    Phone: phone,
    Track: TRACK_LABELS[track] || track,
    Status: 'Pending'
  };
  if (email) fields.Email = email;
  if (business) fields.Business = business;
  if (guests) fields.Guests = Number(guests) || undefined;
  if (notes) fields.Notes = notes;

  const url = `https://api.airtable.com/v0/${baseId}/${encodeURIComponent(tableName)}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ records: [{ fields }], typecast: true })
  });

  if (!response.ok) {
    const text = await response.text();
    return {
      statusCode: 502,
      body: JSON.stringify({ error: 'Airtable error', detail: text })
    };
  }

  const data = await response.json();
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ok: true, id: data.records?.[0]?.id })
  };
};
