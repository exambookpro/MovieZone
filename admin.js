const sb=window.supabase.createClient(window.MOVIEZONE_SUPABASE_URL,window.MOVIEZONE_SUPABASE_KEY);
const $=id=>document.getElementById(id);let currentUser=null;
function status(id,msg){$(id).textContent=msg;}
function slugify(s){return s.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
function safeUrl(v){try{const u=new URL(v);return u.protocol==='https:'?u.href:null}catch{return null}}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function checkSession(){const {data:{session}}=await sb.auth.getSession();if(session)await showDashboard(session.user);}
async function showDashboard(user){currentUser=user;const {data:profile,error}=await sb.from('profiles').select('role').eq('id',user.id).maybeSingle();if(error||profile?.role!=='admin'){await sb.auth.signOut();status('loginStatus','This account is not an authorised MovieZone admin.');return;}$('loginPanel').classList.add('hidden');$('dashboard').classList.remove('hidden');$('movieListPanel').classList.remove('hidden');$('logoutBtn').classList.remove('hidden');await loadAdminMovies();}
$('loginForm').addEventListener('submit',async e=>{e.preventDefault();status('loginStatus','Signing in...');const {data,error}=await sb.auth.signInWithPassword({email:$('email').value,password:$('password').value});if(error){status('loginStatus',error.message);return;}await showDashboard(data.user);});
$('logoutBtn').addEventListener('click',async()=>{await sb.auth.signOut();location.reload()});
$('title').addEventListener('input',()=>{if(!$('movieId').value)$('slug').value=slugify($('title').value)});
function clearSourceForm(){ $('sourceId').value='';$('sourceUrl').value='';$('sourceLabel').value='';$('sourceType').value='mp4';$('sourceQuality').value='';$('sourceLanguage').value='';$('sourceActive').checked=true;$('sourceFormMode').textContent='Add a new source';}
function resetMovieForm(){ $('movieForm').reset();$('movieId').value='';clearSourceForm();$('sourceList').innerHTML='<p class="admin-note">Save or select a movie to manage its sources.</p>';status('saveStatus','');}
$('resetBtn').addEventListener('click',resetMovieForm);
$('newSourceBtn').addEventListener('click',()=>{clearSourceForm();status('sourceStatus','Ready to add a new source.');});
$('movieForm').addEventListener('submit',async e=>{
 e.preventDefault();status('saveStatus','Saving...');
 const title=$('title').value.trim(),slug=slugify($('slug').value||title),rawUrl=$('sourceUrl').value.trim();
 if(!title||!slug){status('saveStatus','Title and slug are required.');return;}
 let validatedUrl=null;
 if(rawUrl){validatedUrl=safeUrl(rawUrl);if(!validatedUrl){status('saveStatus','Source URL must be a valid HTTPS URL.');return;}}
 const file=$('poster').files[0];
 if(file&&(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)){status('saveStatus','Poster must be JPG, PNG or WebP and 5 MB or smaller.');return;}
 const payload={title,slug,category:$('category').value,language:$('language').value.trim(),release_year:$('year').value?Number($('year').value):null,genres:$('genres').value.split(',').map(x=>x.trim()).filter(Boolean),quality:$('quality').value.split(',').map(x=>x.trim()).filter(Boolean),synopsis:$('synopsis').value.trim(),is_published:$('published').checked,featured:$('featured').checked,trending:$('trending').checked};
 if(file){const ext=file.name.split('.').pop().toLowerCase(),path=`${crypto.randomUUID()}.${ext}`;const up=await sb.storage.from('movie-posters').upload(path,file,{upsert:false,contentType:file.type});if(up.error){status('saveStatus',up.error.message);return;}payload.poster_path=path;}
 let movieId=$('movieId').value;
 const res=movieId?await sb.from('movies').update(payload).eq('id',movieId).select().single():await sb.from('movies').insert(payload).select().single();
 if(res.error){status('saveStatus',res.error.message);return;}movieId=res.data.id;$('movieId').value=movieId;
 if(validatedUrl){
  const source={movie_id:movieId,label:$('sourceLabel').value.trim()||'Default',source_type:$('sourceType').value,source_url:validatedUrl,quality:$('sourceQuality').value.trim()||null,language:$('sourceLanguage').value.trim()||null,is_active:$('sourceActive').checked};
  const sourceId=$('sourceId').value;
  const sr=sourceId?await sb.from('movie_sources').update(source).eq('id',sourceId):await sb.from('movie_sources').insert(source);
  if(sr.error){status('saveStatus',`Movie saved, but source failed: ${sr.error.message}`);return;}
  clearSourceForm();
 }
 status('saveStatus','Movie saved successfully.');$('poster').value='';await loadMovieSources(movieId);await loadAdminMovies();
});
async function loadMovieSources(movieId){
 const {data,error}=await sb.from('movie_sources').select('id,label,source_type,source_url,quality,language,is_active').eq('movie_id',movieId).order('created_at',{ascending:true});
 if(error){$('sourceList').textContent=error.message;return;}
 $('sourceList').innerHTML=(data||[]).map(s=>`<div class="admin-item"><div><strong>${esc(s.label||'Untitled source')}</strong><small>${esc(s.source_type.toUpperCase())} · ${esc(s.quality||'Quality not set')} · ${esc(s.language||'Language not set')} · ${s.is_active?'Active':'Inactive'}</small></div><div class="admin-row"><button type="button" class="admin-btn secondary" data-source-edit="${s.id}">Edit</button><button type="button" class="admin-btn danger" data-source-delete="${s.id}">Delete</button></div></div>`).join('')||'<p class="admin-note">No sources added for this title yet.</p>';
}
async function loadAdminMovies(){const {data,error}=await sb.from('movies').select('id,title,category,is_published,release_year').order('created_at',{ascending:false});if(error){$('adminMovieList').textContent=error.message;return;}$('adminMovieList').innerHTML=(data||[]).map(m=>`<div class="admin-item"><div><strong>${esc(m.title)}</strong><small>${esc(m.category)} · ${m.release_year||'Year not set'} · ${m.is_published?'Published':'Draft'}</small></div><div class="admin-row"><button type="button" class="admin-btn secondary" data-edit="${m.id}">Edit</button><button type="button" class="admin-btn danger" data-delete="${m.id}">Delete</button></div></div>`).join('')||'<p class="admin-note">No movies added yet.</p>';}
$('adminMovieList').addEventListener('click',async e=>{
 const edit=e.target.closest('[data-edit]')?.dataset.edit,del=e.target.closest('[data-delete]')?.dataset.delete;
 if(edit){const {data:m,error}=await sb.from('movies').select('*').eq('id',edit).single();if(error||!m){status('saveStatus',error?.message||'Movie not found.');return;}$('movieId').value=m.id;$('title').value=m.title;$('slug').value=m.slug;$('category').value=m.category;$('language').value=m.language||'';$('year').value=m.release_year||'';$('genres').value=(m.genres||[]).join(', ');$('quality').value=(m.quality||[]).join(', ');$('synopsis').value=m.synopsis||'';$('published').checked=m.is_published;$('featured').checked=m.featured;$('trending').checked=m.trending;clearSourceForm();await loadMovieSources(m.id);status('saveStatus',`Editing: ${m.title}`);window.scrollTo({top:0,behavior:'smooth'});}
 if(del&&confirm('Delete this movie and its sources?')){const {error}=await sb.from('movies').delete().eq('id',del);status('saveStatus',error?error.message:'Movie deleted.');if($('movieId').value===del)resetMovieForm();await loadAdminMovies();}
});
$('sourceList').addEventListener('click',async e=>{
 const edit=e.target.closest('[data-source-edit]')?.dataset.sourceEdit,del=e.target.closest('[data-source-delete]')?.dataset.sourceDelete;
 if(edit){const {data:s,error}=await sb.from('movie_sources').select('*').eq('id',edit).single();if(error||!s){status('sourceStatus',error?.message||'Source not found.');return;}$('sourceId').value=s.id;$('sourceLabel').value=s.label||'';$('sourceType').value=s.source_type;$('sourceUrl').value=s.source_url;$('sourceQuality').value=s.quality||'';$('sourceLanguage').value=s.language||'';$('sourceActive').checked=!!s.is_active;$('sourceFormMode').textContent='Editing selected source';status('sourceStatus','Update source details, then click Save movie.');}
 if(del&&confirm('Delete this source?')){const {error}=await sb.from('movie_sources').delete().eq('id',del);status('sourceStatus',error?error.message:'Source deleted.');if($('sourceId').value===del)clearSourceForm();if($('movieId').value)await loadMovieSources($('movieId').value);}
});
checkSession();
