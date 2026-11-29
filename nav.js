(()=>{
  const root=document.documentElement;
  let savedTheme='light';
  try{savedTheme=localStorage.getItem('kt_theme')||'light'}catch{}
  root.dataset.theme=savedTheme==='dark'?'dark':'light';
  const header=document.querySelector('header[data-site-nav]')||document.querySelector('header');
  if(!header)return;
  header.className='kt-site-header';
  header.replaceChildren();

  const brand=document.createElement('button');
  brand.className='kt-brand';
  brand.type='button';
  brand.setAttribute('aria-expanded','false');
  brand.setAttribute('aria-controls','kt-main-navigation');
  brand.setAttribute('aria-label','Open Koolkarni Trips navigation');
  brand.innerHTML='<img src="images/koolkarni-trips-logo.png" alt=""><span><strong>Koolkarni Trips</strong><small>PLACES · PEOPLE · STORIES</small></span><span class="kt-brand-chevron" aria-hidden="true">⌄</span>';

  const nav=document.createElement('nav');
  nav.id='kt-main-navigation';
  nav.className='kt-nav-links';
  nav.setAttribute('aria-label','Main navigation');
  const actions=document.createElement('div');
  actions.className='kt-nav-actions';
  const themeButton=document.createElement('button');themeButton.className='kt-nav-button kt-theme-toggle';themeButton.type='button';
  const updateThemeButton=()=>{const dark=root.dataset.theme==='dark';themeButton.textContent=dark?'☀ Light':'☾ Dark';themeButton.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');themeButton.setAttribute('aria-pressed',String(dark))};
  updateThemeButton();themeButton.addEventListener('click',()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('kt_theme',root.dataset.theme)}catch{}updateThemeButton()});

  const link=(label,url)=>{
    const a=document.createElement('a');a.href=url;a.textContent=label;
    if(location.pathname.endsWith('/'+url)||location.pathname.endsWith(url))a.setAttribute('aria-current','page');
    nav.append(a);return a;
  };
  link('Home','index.html');
  link('Bus','transport.html?mode=bus');
  link('Train','transport.html?mode=train');
  link('Flight','transport.html?mode=flight');
  link('Hotels','hotels.html');
  link('Villas','hotels.html?propertyType=Villa');
  link('My bookings','bookings.html');
  link('Feedback','feedback.html');

  const showNav=open=>{
    nav.classList.toggle('open',open);
    brand.classList.toggle('menu-open',open);
    brand.setAttribute('aria-expanded',String(open));
    brand.setAttribute('aria-label',open?'Close Koolkarni Trips navigation':'Open Koolkarni Trips navigation');
  };
  brand.addEventListener('click',()=>showNav(brand.getAttribute('aria-expanded')!=='true'));
  nav.addEventListener('click',event=>{if(event.target.closest('a'))showNav(false)});
  document.addEventListener('click',event=>{if(!header.contains(event.target))showNav(false)});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')showNav(false)});

  const signIn=document.createElement('a');signIn.className='kt-nav-button';signIn.href='login.html';signIn.textContent='Sign in';
  const signUp=document.createElement('a');signUp.className='kt-nav-button primary';signUp.href='signup.html';signUp.textContent='Create account';
  actions.append(themeButton,signIn,signUp);
  header.append(brand,nav,actions);

  fetch('/api/v1/me',{credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(data=>{
    if(!data?.user)return;
    const user=data.user;
    actions.replaceChildren();
    actions.append(themeButton);const profile=document.createElement('a');profile.className='kt-nav-button';profile.href='profile.html';profile.textContent='My profile';actions.append(profile);
    if(user.role==='operator')link('Operator portal','operator.html');
    if(user.role==='admin')link('Admin portal','admin.html');
    const logout=document.createElement('button');logout.className='kt-nav-button';logout.type='button';logout.textContent='Sign out';logout.addEventListener('click',async()=>{logout.disabled=true;try{await fetch('/api/v1/auth/logout',{method:'POST',credentials:'same-origin'});location.href='index.html'}finally{logout.disabled=false}});actions.append(logout);
  }).catch(()=>{});
})();
