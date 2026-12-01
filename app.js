(() => {
  'use strict';
  const $ = (q, root = document) => root.querySelector(q);
  const grid = $('#event-grid');
  const searchInput = $('#search');
  const typeFilter = $('#type-filter');
  const sortFilter = $('#sort-filter');
  const modal = $('#modal');
  const form = $('#register-form');
  const errorBox = $('#form-error');
  const storageKey = 'campusly-demo-registrations-v1';
  let events = [];
  let selectedEvent = null;
  let toastTimer;
  const typeIcons = {Technical:'âŒ˜',Workshop:'âœŽ',Cultural:'â™«',Sports:'âš½',Seminar:'â—‰',Exhibition:'â–§',Competition:'âœ¦'};
  const typeClasses = {Technical:'technical',Workshop:'workshop',Cultural:'cultural',Sports:'sports',Seminar:'seminar',Exhibition:'exhibition',Competition:'competition'};
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeRead = () => { try { return JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch { return {}; } };
  const safeWrite = value => { try { localStorage.setItem(storageKey, JSON.stringify(value)); return true; } catch { showToast('Your browser could not save this demo registration.'); return false; } };
  const prettyDate = value => { const date = new Date(`${value}T12:00:00`); return Number.isNaN(date.valueOf()) ? 'Date to be announced' : date.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}); };
  const number = value => new Intl.NumberFormat().format(value || 0);

  function setStats() {
    $('#stat-events').textContent = number(events.length);
    $('#stat-attendance').textContent = number(events.reduce((total, event) => total + (Number(event.attended) || 0), 0));
    const ratings = events.filter(event => Number(event.rating) > 0).map(event => ({value:Number(event.rating),count:Number(event.ratingCount)||1}));
    $('#stat-rating').textContent = ratings.length ? `${(ratings.reduce((a,b) => a+b.value*b.count, 0) / ratings.reduce((a,b) => a+b.count, 0)).toFixed(1)} / 5` : 'â€”';
    $('#stat-types').textContent = number(new Set(events.map(event => event.type)).size);
    $('#nav-event-count').textContent = events.length;
    [...new Set(events.map(event => event.type))].sort().forEach(type => {
      const option = document.createElement('option'); option.value = type; option.textContent = type; typeFilter.append(option);
    });
  }

  function filteredEvents() {
    const query = searchInput.value.trim().toLowerCase();
    let result = events.filter(event => {
      const matchesType = typeFilter.value === 'all' || event.type === typeFilter.value;
      const haystack = [event.name,event.type,event.venue,event.organizer,event.department].join(' ').toLowerCase();
      return matchesType && (!query || haystack.includes(query));
    });
    result.sort((a,b) => {
      switch (sortFilter.value) {
        case 'date': return String(a.date).localeCompare(String(b.date));
        case 'rating': return (Number(b.rating)||0) - (Number(a.rating)||0) || b.registrations-a.registrations;
        case 'name': return a.name.localeCompare(b.name);
        default: return b.registrations-a.registrations || a.name.localeCompare(b.name);
      }
    });
    return result;
  }

  function render() {
    const items = filteredEvents();
    $('#result-count').textContent = `Showing ${items.length} of ${events.length} events`;
    $('#empty-state').hidden = items.length > 0;
    grid.hidden = items.length === 0;
    grid.innerHTML = items.map((event,index) => {
      const color = typeClasses[event.type] || 'default';
      const rating = Number(event.rating) > 0 ? `<span class="rating">â˜… ${Number(event.rating).toFixed(1)}</span>` : '';
      return `<article class="event-card" tabindex="0" role="button" aria-label="View ${esc(event.name)}" data-event-id="${esc(event.id)}" style="animation-delay:${Math.min(index*35,280)}ms">
        <div class="event-cover cover-${color}"><span class="cover-symbol" aria-hidden="true">${typeIcons[event.type] || 'âœ³'}</span><span class="event-tag">${esc(event.type)}</span></div>
        <div class="event-body"><div class="event-title-row"><h3 class="event-title">${esc(event.name)}</h3>${rating}</div>
        <div class="event-meta"><span>â—· ${esc(prettyDate(event.date))}</span><span>âŒ– ${esc(event.venue)}</span></div>
        <div class="event-footer"><span class="organizer">${esc(event.organizer)}</span><button class="event-cta" type="button">Explore â†—</button></div></div></article>`;
    }).join('');
    grid.querySelectorAll('.event-card').forEach(card => {
      const open = () => openEvent(events.find(event => String(event.id) === card.dataset.eventId));
      card.addEventListener('click', open);
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
  }

  function openEvent(event) {
    if (!event) return;
    selectedEvent = event;
    const registrations = safeRead();
    const localCount = (registrations[event.id] || []).length;
    const current = (Number(event.registrations) || 0) + localCount;
    const capacity = Number(event.capacity) || 0;
    const remaining = capacity ? Math.max(0,capacity-current) : null;
    $('#modal-type').textContent = `${event.type.toUpperCase()} Â· ${prettyDate(event.date).toUpperCase()}`;
    $('#modal-event-name').textContent = event.name;
    $('#modal-emoji').textContent = typeIcons[event.type] || 'âœ³';
    $('#modal-meta').innerHTML = `<span>âŒ– ${esc(event.venue)}</span><span>â™§ ${esc(event.organizer)}</span><span>âœ³ ${esc(event.department)} department</span>`;
    $('#modal-description').textContent = `${event.name} is a ${event.type.toLowerCase()} hosted by ${event.organizer} at ${event.venue}. This listing is based on the project dataset; use the demo form below to try the registration flow.`;
    $('#spots-copy').textContent = capacity ? `${number(current)} of ${number(capacity)} recorded Â· ${number(remaining)} remaining` : `${number(current)} recorded`;
    $('#spots-progress').style.width = `${capacity ? Math.min(100,current/capacity*100) : 0}%`;
    form.hidden = false; $('#success-state').hidden = true; form.reset(); errorBox.textContent = '';
    form.querySelectorAll('.invalid').forEach(el => el.classList.remove('invalid'));
    modal.classList.add('open'); modal.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; $('#close-modal').focus();
  }
  function closeModal() { modal.classList.remove('open'); modal.setAttribute('aria-hidden','true'); document.body.style.overflow=''; selectedEvent=null; }
  function showToast(message) { const toast=$('#toast'); toast.textContent=message; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>toast.classList.remove('show'),2800); }

  function validate() {
    let firstInvalid = null;
    form.querySelectorAll('[required]').forEach(input => {
      input.classList.remove('invalid');
      const valid = input.type === 'checkbox' ? input.checked : input.checkValidity();
      if (!valid) { input.classList.add('invalid'); firstInvalid ||= input; }
    });
    if (firstInvalid) { errorBox.textContent = firstInvalid.type === 'email' ? 'Enter a valid email address.' : firstInvalid.type === 'checkbox' ? 'Please accept event updates to continue.' : 'Please check the highlighted fields and try again.'; firstInvalid.focus(); return false; }
    return true;
  }

  form.addEventListener('submit', event => {
    event.preventDefault(); errorBox.textContent = '';
    if (!validate() || !selectedEvent) return;
    const data = new FormData(form);
    const registrations = safeRead();
    const list = registrations[selectedEvent.id] || [];
    const email = String(data.get('email')).trim().toLowerCase();
    if (list.some(item => item.email === email)) { errorBox.textContent = 'This email is already registered for this event.'; return; }
    const capacity = Number(selectedEvent.capacity) || 0;
    if (capacity && Number(selectedEvent.registrations) + list.length >= capacity) { errorBox.textContent = 'This event is full. Check back with the organizer for updates.'; return; }
    list.push({name:String(data.get('name')).trim(),email,studentId:String(data.get('studentId')).trim(),year:String(data.get('year')),registeredAt:new Date().toISOString()});
    registrations[selectedEvent.id] = list;
    if (!safeWrite(registrations)) return;
    form.hidden = true; $('#success-state').hidden = false;
    $('#success-copy').textContent = `Thanks, ${String(data.get('name')).trim()}! Your demo registration for ${selectedEvent.name} is saved in this browser. Event details: ${prettyDate(selectedEvent.date)} at ${selectedEvent.venue}.`;
    showToast('Your demo registration is saved on this device.');
  });

  [searchInput,typeFilter,sortFilter].forEach(el => el.addEventListener(el===searchInput?'input':'change',render));
  $('#clear-filters').addEventListener('click',e=>{e.preventDefault();searchInput.value='';typeFilter.value='all';sortFilter.value='popular';render();$('#events').scrollIntoView({behavior:'smooth'});});
  $('#reset-search').addEventListener('click',()=>{$('#clear-filters').click();});
  $('#close-modal').addEventListener('click',closeModal); $('#done-button').addEventListener('click',closeModal);
  modal.addEventListener('click',e=>{if(e.target===modal)closeModal();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('open'))closeModal();});
  $('#menu-toggle').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
  document.querySelectorAll('.nav-link').forEach(link=>link.addEventListener('click',()=>{$('#sidebar').classList.remove('open');document.querySelectorAll('.nav-link').forEach(item=>item.classList.remove('active'));link.classList.add('active');}));
  if ('IntersectionObserver' in window) { const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('in-view');observer.unobserve(entry.target);}}),{threshold:.09});document.querySelectorAll('.reveal').forEach(node=>observer.observe(node)); } else document.querySelectorAll('.reveal').forEach(node=>node.classList.add('in-view'));

  fetch('./events.json').then(response=>{if(!response.ok)throw new Error(`Could not load event data (${response.status})`);return response.json();}).then(data=>{if(!Array.isArray(data)||!data.length)throw new Error('The event data is empty or invalid.');events=data;setStats();render();}).catch(error=>{console.error(error);$('#result-count').textContent='Event data could not be loaded.';grid.innerHTML='<div class="empty-state"><div>!</div><h3>We could not load the event list</h3><p>Make sure events.json is in the same folder and open the site through a local web server.</p></div>';});
})();


