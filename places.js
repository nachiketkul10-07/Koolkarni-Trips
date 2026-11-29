/**
 * Koolkarni Trips — Places Autocomplete Engine
 * Supports high-speed prefix search against 558,013 GeoNames Indian settlements,
 * accessible dropdown menu, keyboard navigation, and native datalist fallback.
 */
(() => {
  const debounceTimers = new WeakMap();

  function createDropdown(input) {
    let dropdown = input.parentElement.querySelector('.kt-autocomplete-dropdown');
    if (!dropdown) {
      dropdown = document.createElement('div');
      dropdown.className = 'kt-autocomplete-dropdown';
      dropdown.setAttribute('role', 'listbox');
      dropdown.style.cssText = `
        position: absolute;
        z-index: 1000;
        top: 100%;
        left: 0;
        right: 0;
        max-height: 280px;
        overflow-y: auto;
        background: var(--card-bg, #ffffff);
        border: 1px solid var(--kt-border, #d8d0ba);
        border-radius: var(--radius-md, 12px);
        box-shadow: 0 12px 32px rgba(8, 24, 32, 0.15);
        margin-top: 6px;
        display: none;
      `;
      input.parentElement.style.position = 'relative';
      input.parentElement.appendChild(dropdown);
    }
    return dropdown;
  }

  function renderChoices(input, dropdown, places, query) {
    dropdown.replaceChildren();
    if (!places || !places.length) {
      dropdown.style.display = 'none';
      return;
    }

    places.forEach((place, index) => {
      const item = document.createElement('div');
      item.className = 'kt-autocomplete-item';
      item.setAttribute('role', 'option');
      item.dataset.index = index;
      item.dataset.value = place.label || place.name;
      item.style.cssText = `
        padding: 10px 14px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        border-bottom: 1px solid var(--line, #e6ddc4);
        transition: background 0.15s ease;
      `;

      const mainText = document.createElement('div');
      mainText.innerHTML = `<strong>${escapeHtml(place.name)}</strong> <small style="color:var(--muted,#5e6f75);display:block;font-size:0.8rem">${escapeHtml([place.admin1Name, place.countryName].filter(Boolean).join(', '))}</small>`;

      const badge = document.createElement('span');
      badge.className = 'result-badge';
      badge.style.fontSize = '0.72rem';
      badge.textContent = place.population ? `${Math.round(place.population / 1000)}k pop` : 'Town';

      item.appendChild(mainText);
      item.appendChild(badge);

      item.addEventListener('mouseenter', () => {
        dropdown.querySelectorAll('.kt-autocomplete-item').forEach(el => el.style.background = 'transparent');
        item.style.background = 'rgba(248, 176, 72, 0.15)';
      });

      item.addEventListener('mousedown', (e) => {
        e.preventDefault();
        selectChoice(input, dropdown, place.label || place.name);
      });

      dropdown.appendChild(item);
    });

    dropdown.style.display = 'block';
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>"']/g, m => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[m]));
  }

  function selectChoice(input, dropdown, value) {
    input.value = value;
    dropdown.style.display = 'none';
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  document.querySelectorAll('[data-place-search]').forEach(input => {
    const dropdown = createDropdown(input);
    let selectedIndex = -1;

    input.addEventListener('input', () => {
      clearTimeout(debounceTimers.get(input));
      const q = input.value.trim();
      if (q.length < 2) {
        dropdown.style.display = 'none';
        return;
      }

      debounceTimers.set(input, setTimeout(async () => {
        try {
          const res = await fetch('/api/v1/places?q=' + encodeURIComponent(q));
          const data = await res.json();
          const places = data.places || [];

          // Sync with HTML datalist fallback if present
          const listId = input.getAttribute('list');
          if (listId) {
            const list = document.getElementById(listId);
            if (list) {
              list.replaceChildren(...places.map(p => {
                const opt = document.createElement('option');
                opt.value = p.label || p.name;
                return opt;
              }));
            }
          }

          // Custom accessible dropdown
          selectedIndex = -1;
          renderChoices(input, dropdown, places, q);
        } catch (err) {
          console.warn('Place search error:', err);
        }
      }, 200));
    });

    input.addEventListener('keydown', (e) => {
      const items = dropdown.querySelectorAll('.kt-autocomplete-item');
      if (!items.length || dropdown.style.display === 'none') return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedIndex = (selectedIndex + 1) % items.length;
        highlightItem(items, selectedIndex);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedIndex = (selectedIndex - 1 + items.length) % items.length;
        highlightItem(items, selectedIndex);
      } else if (e.key === 'Enter') {
        if (selectedIndex >= 0 && items[selectedIndex]) {
          e.preventDefault();
          selectChoice(input, dropdown, items[selectedIndex].dataset.value);
        }
      } else if (e.key === 'Escape') {
        dropdown.style.display = 'none';
      }
    });

    function highlightItem(items, idx) {
      items.forEach((item, i) => {
        item.style.background = (i === idx) ? 'rgba(248, 176, 72, 0.22)' : 'transparent';
        if (i === idx) item.scrollIntoView({ block: 'nearest' });
      });
    }

    document.addEventListener('click', (e) => {
      if (!input.parentElement.contains(e.target)) {
        dropdown.style.display = 'none';
      }
    });
  });
})();
