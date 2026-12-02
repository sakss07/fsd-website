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
  let rosterByEvent = Object.create(null);
  let ratingRecords = [];
  let attendeeRecords = [];
  let attendanceEventById = new Map();
  let toastTimer;
  const typeIcons = {Technical:'T',Workshop:'W',Cultural:'C',Sports:'S',Seminar:'O',Exhibition:'E',Competition:'+'};
  const typeClasses = {Technical:'technical',Workshop:'workshop',Cultural:'cultural',Sports:'sports',Seminar:'seminar',Exhibition:'exhibition',Competition:'competition'};
  const typeImages = {"Technical":"https://images.unsplash.com/photo-1735494034924-f4fd13af1cea?auto=format&fit=crop&w=1000&q=85","Workshop":"https://images.unsplash.com/photo-1758522274307-6c3ce4d6fca2?auto=format&fit=crop&w=1000&q=85","Cultural":"https://images.unsplash.com/photo-1776883291831-ca37d8677358?auto=format&fit=crop&w=1000&q=85","Sports":"https://images.unsplash.com/photo-1638569693647-783d982f478d?auto=format&fit=crop&w=1000&q=85","Seminar":"https://images.unsplash.com/photo-1778876088510-84d7d8defaaa?auto=format&fit=crop&w=1000&q=85","Exhibition":"https://images.unsplash.com/photo-1768982417409-e8ed0361fc57?auto=format&fit=crop&w=1000&q=85","Competition":"https://images.unsplash.com/photo-1786025000198-29a968f7e3c9?auto=format&fit=crop&w=1000&q=85"};
  const typeImageDescriptions = {Technical:'students collaborating on a technology project',Workshop:'a student learning to paint in a studio',Cultural:'a crowd enjoying a live music performance',Sports:'students playing basketball',Seminar:'an audience attending a campus presentation',Exhibition:'visitors viewing artwork in a gallery',Competition:'students playing chess in a tournament'};
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeRead = () => { try { return JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch { return {}; } };
  const safeWrite = value => { try { localStorage.setItem(storageKey, JSON.stringify(value)); return true; } catch { showToast('Your browser could not save this demo registration.'); return false; } };
  const prettyDate = value => { const date = new Date(`${value}T12:00:00`); return Number.isNaN(date.valueOf()) ? 'Date to be announced' : date.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}); };
  const number = value => new Intl.NumberFormat().format(value || 0);

  function setStats() {
    attendanceEventById=new Map(events.map(event=>[String(event.id),event]));
    populateAttendeeTypeFilter();
    populateAttendeeEventFilter();
    $('#stat-events').textContent = number(events.length);
    $('#stat-attendance').textContent = number(events.reduce((total, event) => total + (Number(event.attended) || 0), 0));
    const ratings = events.filter(event => Number(event.rating) > 0).map(event => ({value:Number(event.rating),count:Number(event.ratingCount)||1}));
    $('#stat-rating').textContent = ratings.length ? `${(ratings.reduce((a,b) => a+b.value*b.count, 0) / ratings.reduce((a,b) => a+b.count, 0)).toFixed(1)} / 5` : '-';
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
      const image = typeImages[event.type] || 'competition.svg';
      const rating = Number(event.rating) > 0 ? `<span class="rating">Rating ${Number(event.rating).toFixed(1)}</span>` : '';
      return `<article class="event-card" tabindex="0" role="button" aria-label="View ${esc(event.name)}" data-event-id="${esc(event.id)}" style="animation-delay:${Math.min(index*35,280)}ms">
        <div class="event-cover cover-${color}"><img class="event-art" src="${image}" alt="${esc(event.type)} event photo: ${esc(typeImageDescriptions[event.type] || 'campus event artwork')}" loading="lazy"><span class="event-tag">${esc(event.type)}</span></div>
        <div class="event-body"><div class="event-title-row"><h3 class="event-title">${esc(event.name)}</h3>${rating}</div>
        <div class="event-meta"><span>Date: ${esc(prettyDate(event.date))}</span><span>Venue: ${esc(event.venue)}</span></div>
        <div class="event-footer"><span class="organizer">${esc(event.organizer)}</span><button class="event-cta" type="button">Explore &rarr;</button></div></div></article>`;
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
    updateSpots(event);
    $('#modal-type').textContent = `${event.type.toUpperCase()} / ${prettyDate(event.date).toUpperCase()}`;
    $('#modal-event-name').textContent = event.name;
    $('#modal-emoji').src = typeImages[event.type] || typeImages.Competition;
    $('#modal-emoji').alt = `${event.type} event photo: ${typeImageDescriptions[event.type] || 'campus event'}`;
    $('#modal-meta').innerHTML = `<span>Venue: ${esc(event.venue)}</span><span>Organizer: ${esc(event.organizer)}</span><span>Department: ${esc(event.department)}</span>`;
    $('#modal-description').textContent = `${event.name} is a ${event.type.toLowerCase()} hosted by ${event.organizer} at ${event.venue}. This listing is based on the project dataset; use the demo form below to try the registration flow.`;
    form.hidden = false; $('#success-state').hidden = true; form.reset(); errorBox.textContent = '';
    form.querySelectorAll('.invalid').forEach(el => el.classList.remove('invalid'));
    renderRegistrations(event);
    modal.classList.add('open'); modal.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; $('#close-modal').focus();
  }
  function updateSpots(event) {
    const localCount = (safeRead()[event.id] || []).length;
    const rosterCount = Object.prototype.hasOwnProperty.call(rosterByEvent,event.id)
      ? rosterByEvent[event.id].length
      : (Number(event.registrations) || 0);
    const current = rosterCount + localCount;
    const capacity = Number(event.capacity) || 0;
    const remaining = capacity ? Math.max(0,capacity-current) : null;
  }
  function renderRegistrations(event) {
    const demoRecords = safeRead()[event.id] || [];
    const datasetRecords = rosterByEvent[event.id] || [];
    const records = [...datasetRecords.map(record => ({...record,source:'dataset'})), ...demoRecords.map(record => ({...record,source:'demo'}))];
    $('#registration-count').textContent = `${number(records.length)} ${records.length === 1 ? 'student' : 'students'}`;
    const status = $('#roster-status');
    if (status && !Object.keys(rosterByEvent).length) status.textContent = 'Choose College_Event_Management_Cleaned_Phase1.csv to display its roster. The file stays in this browser and is not uploaded.';
    if (!records.length) {
      $('#registration-list').innerHTML = '<div class="registration-empty">No roster loaded for this event yet. Choose the CSV above to view confirmed students.</div>';
      return;
    }
    $('#registration-list').innerHTML = [...records].reverse().map(record => {
      if (record.source === 'dataset') {
        return `<article class="registration-row dataset-registration"><div class="registration-main"><strong>Student ID: ${esc(record.studentId || 'Not provided')}</strong><span>${esc(record.year ? `Year ${record.year}` : 'Year not provided')}</span></div><div class="registration-details"><span>Status: ${esc(record.status || 'Registered')}</span><small>Registered ${esc(record.registeredDate ? prettyDate(record.registeredDate) : 'date not provided')}</small></div></article>`;
      }
      const registeredDate = String(record.registeredAt || '').slice(0,10);
      const dateLabel = registeredDate ? prettyDate(registeredDate) : 'Recently';
      return `<article class="registration-row"><div class="registration-main"><strong>${esc(record.name)}</strong><span>${esc(record.email)}</span></div><div class="registration-details"><span>Student ID: ${esc(record.studentId)}</span><span>${esc(record.year)}</span><small>Registered ${esc(dateLabel)} · Demo sign-up</small></div></article>`;
    }).join('');
  }
  function populateAttendeeTypeFilter() {
    const select=$('#attendee-type-filter');
    if (!select) return;
    const selected=select.value||'all';
    select.innerHTML='<option value="all">All event types</option>';
    [...new Set(events.map(event=>event.type).filter(Boolean))].sort().forEach(type=>{const option=document.createElement('option');option.value=type;option.textContent=type;select.append(option);});
    select.value=[...select.options].some(option=>option.value===selected)?selected:'all';
  }
  function populateAttendeeEventFilter() {
    const select=$('#attendee-event-filter');
    if (!select || !attendeeRecords.length) return;
    const ids=[...new Set(attendeeRecords.map(record=>String(record.i)))];
    const selected=select.value || 'all';
    select.innerHTML='<option value="all">All events</option>';
    ids.map(id=>[id,attendanceEventById.get(id)?.name || `Event ${id}`]).sort((x,y)=>x[1].localeCompare(y[1])).forEach(([id,name])=>{const option=document.createElement('option');option.value=id;option.textContent=name;select.append(option);});
    select.value=ids.includes(selected)?selected:'all';
  }
  function renderAttendees() {
    const selectedType=$('#attendee-type-filter').value;
    const selectedEvent=$('#attendee-event-filter').value;
    const query=$('#attendee-student-search').value.trim().toLowerCase();
    const records=attendeeRecords.filter(record=>{const event=attendanceEventById.get(String(record.i))||{};return (selectedType==='all'||event.type===selectedType)&&(selectedEvent==='all'||String(record.i)===selectedEvent)&&(!query||String(record.s).toLowerCase().includes(query));});
    $('#attendees-status').textContent=`Showing ${number(records.length)} of ${number(attendeeRecords.length)} attendance records. The dataset contains ${number(new Set(attendeeRecords.map(record=>record.s)).size)} unique student IDs; names and emails are not provided.`;
    const list=$('#attendee-student-list');
    if (!records.length) { list.innerHTML='<div class="registration-empty">No attendance records match these filters.</div>'; return; }
    list.innerHTML=records.map(record=>{const event=attendanceEventById.get(String(record.i))||{};return `<article class="attendee-student-row"><strong>${esc(record.s)}</strong><span>${esc(record.y?`Year ${record.y}`:'Year not provided')}</span><span class="attendee-event-name">${esc(event.name||`Event ${record.i}`)} · ${esc(event.type||'Event type not provided')}</span><span>${esc(event.venue||'Venue not provided')}</span><small>Event ${esc(event.date?prettyDate(event.date):'date not provided')} · Registered ${esc(record.d?prettyDate(record.d):'date not provided')}</small></article>`;}).join('');
  }
  function loadAttendees() {
    const status=$('#attendees-status');
    fetch('./attendees.json?v=attendee-v2').then(response=>{if(!response.ok)throw new Error(`Could not load attendee details (${response.status}).`);return response.json();}).then(records=>{
      if(!Array.isArray(records))throw new Error('Attendee details are not in the expected format.');
      attendeeRecords=records.filter(record=>record.s&&record.i);
      populateAttendeeTypeFilter();
      populateAttendeeEventFilter();
      renderAttendees();
    }).catch(error=>{console.error(error);status.textContent='Attendee details could not be loaded. Refresh the page and try again.';$('#attendee-student-list').innerHTML='<div class="registration-empty">Attendee details are temporarily unavailable.</div>';});
  }
  $('#attendee-type-filter').addEventListener('change',renderAttendees);
  $('#attendee-event-filter').addEventListener('change',renderAttendees);
  $('#attendee-student-search').addEventListener('input',renderAttendees);
  loadAttendees();
  function renderRatingStudents() {
    const selectedType=$('#rating-type-filter').value;
    const selectedEvent=$('#rating-event-select').value;
    const query=$('#rating-student-search').value.trim().toLowerCase();
    const records=ratingRecords.filter(record=>
      (selectedType==='all' || record.eventType===selectedType) &&
      (selectedEvent==='all' || record.eventId===selectedEvent) &&
      (!query || record.studentId.toLowerCase().includes(query))
    );
    const list=$('#rating-student-list');
    $('#ratings-status').textContent=`Showing ${number(records.length)} of ${number(ratingRecords.length)} rating records. Names and emails are not included in the supplied dataset.`;
    if (!records.length) {
      list.innerHTML='<div class="registration-empty">No ratings match these filters. Try another event, type, or student ID.</div>';
      return;
    }
    list.innerHTML=records.map(record=>`<article class="rating-student-row">
      <strong>${esc(record.studentId)}</strong><span class="rating-score">${esc(record.rating)} / 5</span>
      <span class="rating-event-name">${esc(record.eventName)} · ${esc(record.eventType)}</span>
      <span>Status: ${esc(record.status || 'Not provided')}</span>
      <small>Rated ${esc(record.date ? prettyDate(record.date) : 'date not provided')}</small>
    </article>`).join('');
  }
  function loadRatingRecords() {
    const status=$('#ratings-status');
    fetch('./ratings.json').then(response=>{
      if (!response.ok) throw new Error(`Could not load student rating details (${response.status}).`);
      return response.json();
    }).then(records=>{
      if (!Array.isArray(records)) throw new Error('Student rating details are not in the expected format.');
      ratingRecords=records.filter(record=>record.studentId && Number(record.rating)>=1 && Number(record.rating)<=5);
      const types=[...new Set(ratingRecords.map(record=>record.eventType).filter(Boolean))].sort();
      const typeSelect=$('#rating-type-filter');
      types.forEach(type=>{const option=document.createElement('option');option.value=type;option.textContent=type;typeSelect.append(option);});
      const eventMap=new Map();
      ratingRecords.forEach(record=>{if(!eventMap.has(record.eventId))eventMap.set(record.eventId,record.eventName);});
      [...eventMap.entries()].sort((a,b)=>a[1].localeCompare(b[1])).forEach(([id,name])=>{const option=document.createElement('option');option.value=id;option.textContent=name;$('#rating-event-select').append(option);});
      renderRatingStudents();
    }).catch(error=>{
      console.error(error);
      status.textContent='Student rating details could not be loaded. Refresh the page and try again.';
      $('#rating-student-list').innerHTML='<div class="registration-empty">Rating details are temporarily unavailable.</div>';
    });
  }
  $('#rating-type-filter').addEventListener('change',renderRatingStudents);
  $('#rating-event-select').addEventListener('change',renderRatingStudents);
  $('#rating-student-search').addEventListener('input',renderRatingStudents);
  loadRatingRecords();
  function parseCsv(text) {
    const rows=[]; let row=[]; let value=''; let quoted=false;
    for (let i=0;i<text.length;i++) {
      const char=text[i];
      if (quoted) {
        if (char==='"' && text[i+1]==='"') { value+='"'; i++; }
        else if (char==='"') quoted=false;
        else value+=char;
      } else if (char==='"') quoted=true;
      else if (char===',') { row.push(value); value=''; }
      else if (char==='\n') { row.push(value.replace(/\r$/,'')); rows.push(row); row=[]; value=''; }
      else value+=char;
    }
    if (value.length || row.length) { row.push(value.replace(/\r$/,'')); rows.push(row); }
    return rows;
  }
  const ratingsInput=$('#ratings-file');
  if (ratingsInput) ratingsInput.addEventListener('change',async event=>{
    const file=event.target.files && event.target.files[0];
    if (!file) return;
    const status=$('#ratings-status');
    try {
      const rows=parseCsv(await file.text());
      if (rows.length<2) throw new Error('The selected CSV has no rating rows.');
      const headers=rows[0].map(value=>value.trim().replace(/^\uFEFF/,'').toLowerCase().replace(/[^a-z0-9]/g,''));
      const column=name=>headers.indexOf(name);
      const eventIdColumn=column('eventid'),studentColumn=column('studentid'),ratingColumn=column('satisfactionrating');
      if (eventIdColumn<0 || studentColumn<0 || ratingColumn<0) throw new Error('This CSV must include Event_ID, Student_ID, and Satisfaction_Rating columns.');
      const statusColumn=column('attendancestatus'),dateColumn=column('registrationdate');
      const next=Object.create(null);
      rows.slice(1).forEach(row=>{
        const eventId=String(row[eventIdColumn]||'').trim(),studentId=String(row[studentColumn]||'').trim();
        const rating=Number(String(row[ratingColumn]||'').trim());
        if (!eventId || !studentId || !Number.isFinite(rating) || rating<1 || rating>5) return;
        (next[eventId] ||= []).push({studentId,rating,status:statusColumn>=0?String(row[statusColumn]||'').trim():'',date:dateColumn>=0?String(row[dateColumn]||'').trim():''});
      });
      ratingByEvent=next;
      const count=Object.values(next).reduce((total,items)=>total+items.length,0);
      const select=$('#rating-event-select'); select.disabled=false; select.value='';
      status.textContent=`Loaded ${number(count)} rating responses across ${number(Object.keys(next).length)} events. Student IDs are only held in this browser session.`;
      renderRatingStudents();
    } catch(error) {
      status.textContent=error.message || 'Could not read this CSV. Check the file and try again.';
      showToast('Could not load the ratings CSV.');
    }
  });
  $('#rating-event-select').addEventListener('change',renderRatingStudents);
  function toggleDetailPanel(buttonId,panelId) {
    const button=$('#'+buttonId),panel=$('#'+panelId);
    button.addEventListener('click',()=>{
      const open=panel.hidden;
      panel.hidden=!open;
      button.setAttribute('aria-expanded',String(open));
      if(open) panel.scrollIntoView({behavior:'smooth',block:'nearest'});
    });
  }
  toggleDetailPanel('attendance-details-toggle','attendance-breakdown');
  toggleDetailPanel('rating-details-toggle','rating-breakdown');
  toggleDetailPanel('types-details-toggle','types-breakdown');
  document.querySelectorAll('[data-close-panel]').forEach(button=>button.addEventListener('click',()=>{
    const panel=$('#'+button.dataset.closePanel); panel.hidden=true;
    const toggle=button.dataset.closePanel==='rating-breakdown' ? $('#rating-details-toggle') : $('#types-details-toggle');
    toggle.setAttribute('aria-expanded','false');
  }));
  document.querySelectorAll('[data-event-type]').forEach(button=>button.addEventListener('click',()=>{
    typeFilter.value=button.dataset.eventType; render();
    $('#events').scrollIntoView({behavior:'smooth'});
  }));
  const rosterInput = $('#roster-file');
  if (rosterInput) rosterInput.addEventListener('change', async event => {
    const file=event.target.files && event.target.files[0];
    if (!file) return;
    const status=$('#roster-status');
    try {
      const rows=parseCsv(await file.text());
      if (rows.length<2) throw new Error('The selected CSV has no student rows.');
      const headers=rows[0].map(value=>value.trim().replace(/^\uFEFF/,'').toLowerCase().replace(/[^a-z0-9]/g,''));
      const column=name=>headers.indexOf(name);
      const eventIdColumn=column('eventid'), studentColumn=column('studentid');
      if (eventIdColumn<0 || studentColumn<0) throw new Error('This CSV must include Event_ID and Student_ID columns.');
      const yearColumn=column('studentyear'), statusColumn=column('attendancestatus'), dateColumn=column('registrationdate');
      const next=Object.create(null);
      rows.slice(1).forEach(row=>{
        const eventId=String(row[eventIdColumn]||'').trim();
        const studentId=String(row[studentColumn]||'').trim();
        if (!eventId || !studentId) return;
        const attendance=String(statusColumn>=0 ? row[statusColumn] : '').trim();
        if (attendance.toLowerCase()==='cancelled') return;
        (next[eventId] ||= []).push({
          studentId,
          year:yearColumn>=0 ? String(row[yearColumn]||'').trim().replace(/\.0$/,'') : '',
          status:attendance || 'Registered',
          registeredDate:dateColumn>=0 ? String(row[dateColumn]||'').trim() : ''
        });
      });
      rosterByEvent=next;
      const count=Object.values(next).reduce((total,list)=>total+list.length,0);
      status.textContent=`Loaded ${number(count)} non-cancelled registrations across ${number(Object.keys(next).length)} events. Student IDs stay in this browser session only.`;
      if (selectedEvent) { updateSpots(selectedEvent); renderRegistrations(selectedEvent); }
      showToast('Dataset roster loaded in this browser.');
    } catch (error) {
      status.textContent=error.message || 'Could not read this CSV. Check the file and try again.';
      showToast('Could not load the roster CSV.');
    }
  });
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
    const existingCount = Object.prototype.hasOwnProperty.call(rosterByEvent,selectedEvent.id) ? rosterByEvent[selectedEvent.id].length : (Number(selectedEvent.registrations) || 0);
    if (capacity && existingCount + list.length >= capacity) { errorBox.textContent = 'This event is full. Check back with the organizer for updates.'; return; }
    const student = {name:String(data.get('name')).trim(),email,studentId:String(data.get('studentId')).trim(),year:String(data.get('year')),registeredAt:new Date().toISOString()};
    list.push(student);
    registrations[selectedEvent.id] = list;
    if (!safeWrite(registrations)) return;
    form.hidden = true; $('#success-state').hidden = false;
    $('#success-copy').textContent = `Your registration for ${selectedEvent.name} is saved in this browser. Details:`;
    $('#success-details').innerHTML = `<dl><div><dt>Name</dt><dd>${esc(student.name)}</dd></div><div><dt>Email</dt><dd>${esc(student.email)}</dd></div><div><dt>Student ID</dt><dd>${esc(student.studentId)}</dd></div><div><dt>Year</dt><dd>${esc(student.year)}</dd></div></dl>`;
    renderRegistrations(selectedEvent);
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