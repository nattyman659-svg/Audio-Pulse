const SEARCH ='https://archive.org/advancedsearch.php';

export async function fetchBooks(page = 1, query = '') {
    const q = `collection:librivoxaudio AND mediatype:audio ${query ? 'AND title:('+ query + ')' : ''}`;
    const params = new URLSearchParams({
        q,
        rows: '30' ,
        page: string (page),
        output: 'json',
        sort: 'downloads desc'
    });
     ['identifier', 'title', 'creator'].forEach(f => params.append('fl[]', f));

  const res = await fetch(`${SEARCH}?${params}`);
  if (!res.ok) throw new Error('Archive search failed: ' + res.status);
  const data = await res.json();

  return data.response.docs.map(d => ({
    id: d.identifier,
    title: d.title,
    author: d.creator || 'Unknown author',
    cover: `https://archive.org/services/img/${d.identifier}`,
  }));
}

export async function fetchChapters(id) {
  const res = await fetch(`https://archive.org/metadata/${id}`);
  if (!res.ok) throw new Error('Metadata failed: ' + res.status);
  const data = await res.json();

  return data.files
    .filter(f => f.format === '64Kbps MP3' || f.format === 'VBR MP3')
    .map(f => ({
      name: f.title || f.name,
      url: `https://archive.org/download/${id}/${encodeURIComponent(f.name)}`,
      length: f.length,
    }));
}