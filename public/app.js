(() => {
  const API_BASE =
    window.location.protocol === 'file:'
      ? 'http://localhost:3000/api/v1'
      : `${window.location.origin}/api/v1`;

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const form = document.getElementById('registerBakeryForm');
  const formAlert = document.getElementById('formAlert');
  const submitBtn = document.getElementById('submitBtn');
  const submitLabel = submitBtn.querySelector('.btn-label');
  const submitSpinner = submitBtn.querySelector('.btn-spinner');

  const successView = document.getElementById('successView');
  const registerAnotherBtn = document.getElementById('registerAnotherBtn');

  const bakeryNameInput = document.getElementById('bakeryName');
  const bakeryDescInput = document.getElementById('bakeryDescription');
  const ownerNameInput = document.getElementById('ownerName');
  const ownerPhoneInput = document.getElementById('ownerPhone');
  const ownerEmailInput = document.getElementById('ownerEmail');
  const ownerPasswordInput = document.getElementById('ownerPassword');
  const confirmPasswordInput = document.getElementById('confirmPassword');

  const bakeryNameCount = document.getElementById('bakeryNameCount');
  const bakeryDescCount = document.getElementById('bakeryDescCount');
  const strengthFill = document.getElementById('strengthFill');
  const passwordHint = document.getElementById('passwordHint');

  const bakeriesGrid = document.getElementById('bakeriesGrid');
  const bakeriesCountPill = document.getElementById('bakeriesCountPill');

  // --- Helpers de UI ---
  function setFieldError(fieldName, message) {
    const wrapper = form.querySelector(`.field[data-field="${fieldName}"]`);
    const errEl = document.getElementById(`err-${fieldName}`);
    if (!wrapper || !errEl) return;

    if (message) {
      wrapper.classList.add('has-error');
      errEl.textContent = message;
    } else {
      wrapper.classList.remove('has-error');
      errEl.textContent = '';
    }
  }

  function clearAllErrors() {
    form.querySelectorAll('.field').forEach((el) => el.classList.remove('has-error'));
    form.querySelectorAll('.field-error').forEach((el) => {
      el.textContent = '';
    });
    hideAlert();
  }

  function showAlert(message) {
    formAlert.textContent = message;
    formAlert.hidden = false;
  }

  function hideAlert() {
    formAlert.textContent = '';
    formAlert.hidden = true;
  }

  function setLoading(loading) {
    submitBtn.disabled = loading;
    submitLabel.textContent = loading ? 'Registrando pastelería…' : 'Crear pastelería y cuenta';
    submitSpinner.hidden = !loading;
  }

  function formatDateEs(isoString) {
    try {
      const date = new Date(isoString);
      return new Intl.DateTimeFormat('es-MX', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date);
    } catch {
      return isoString;
    }
  }

  // --- Contadores y fuerza de contraseña ---
  function updateCounters() {
    bakeryNameCount.textContent = `${bakeryNameInput.value.length} / 80`;
    bakeryDescCount.textContent = `${bakeryDescInput.value.length} / 300`;
  }

  function updatePasswordStrength() {
    const val = ownerPasswordInput.value;
    if (!val) {
      strengthFill.style.width = '0%';
      passwordHint.textContent = 'Usa al menos 8 caracteres.';
      return;
    }

    let score = 0;
    if (val.length >= 8) score += 1;
    if (val.length >= 12) score += 1;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 1;
    if (/\d/.test(val) || /[^A-Za-z0-9]/.test(val)) score += 1;

    const states = [
      { width: '25%', color: '#b42318', text: 'Muy corta (mínimo 8 caracteres).' },
      { width: '50%', color: '#d97706', text: 'Aceptable. Agrega números o mayúsculas.' },
      { width: '75%', color: '#b85d3b', text: 'Buena contraseña.' },
      { width: '100%', color: '#2d6a4f', text: 'Contraseña segura.' },
    ];

    const state = val.length < 8 ? states[0] : states[Math.min(score, 3)];
    strengthFill.style.width = state.width;
    strengthFill.style.backgroundColor = state.color;
    passwordHint.textContent = state.text;
  }

  bakeryNameInput.addEventListener('input', () => {
    updateCounters();
    setFieldError('pasteleria.nombre', '');
  });

  bakeryDescInput.addEventListener('input', () => {
    updateCounters();
    setFieldError('pasteleria.descripcion', '');
  });

  ownerNameInput.addEventListener('input', () => setFieldError('repostera.nombre', ''));
  ownerPhoneInput.addEventListener('input', () => setFieldError('repostera.telefono', ''));
  ownerEmailInput.addEventListener('input', () => setFieldError('repostera.email', ''));

  ownerPasswordInput.addEventListener('input', () => {
    updatePasswordStrength();
    setFieldError('repostera.password', '');
    if (confirmPasswordInput.value) {
      setFieldError('confirmPassword', '');
    }
  });

  confirmPasswordInput.addEventListener('input', () => setFieldError('confirmPassword', ''));

  // Toggle visibilidad de contraseñas
  form.querySelectorAll('.toggle-password').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      const isPassword = target.type === 'password';
      target.type = isPassword ? 'text' : 'password';
      btn.textContent = isPassword ? 'Ocultar' : 'Mostrar';
    });
  });

  // --- Validación en cliente (alineada con AuthService.registerBakery) ---
  function validateForm() {
    clearAllErrors();
    let valid = true;

    const nombrePasteleria = bakeryNameInput.value.trim();
    const descripcion = bakeryDescInput.value.trim();
    const nombreRepostera = ownerNameInput.value.trim();
    const telefono = ownerPhoneInput.value.trim();
    const email = ownerEmailInput.value.trim();
    const password = ownerPasswordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    if (!nombrePasteleria) {
      setFieldError('pasteleria.nombre', 'El nombre de la pastelería es obligatorio.');
      valid = false;
    } else if (nombrePasteleria.length < 3 || nombrePasteleria.length > 80) {
      setFieldError(
        'pasteleria.nombre',
        'El nombre de la pastelería debe tener entre 3 y 80 caracteres.'
      );
      valid = false;
    }

    if (descripcion.length > 300) {
      setFieldError(
        'pasteleria.descripcion',
        'La descripción no puede exceder 300 caracteres.'
      );
      valid = false;
    }

    if (!nombreRepostera) {
      setFieldError('repostera.nombre', 'El nombre de la repostera es obligatorio.');
      valid = false;
    }

    if (!telefono) {
      setFieldError('repostera.telefono', 'El teléfono es obligatorio.');
      valid = false;
    }

    if (!email || !EMAIL_REGEX.test(email)) {
      setFieldError('repostera.email', 'Ingresa un correo electrónico válido.');
      valid = false;
    }

    if (!password || password.trim() === '') {
      setFieldError('repostera.password', 'La contraseña es obligatoria.');
      valid = false;
    } else if (password.length < 8) {
      setFieldError('repostera.password', 'La contraseña debe tener al menos 8 caracteres.');
      valid = false;
    }

    if (confirmPassword !== password) {
      setFieldError('confirmPassword', 'Las contraseñas no coinciden.');
      valid = false;
    }

    return valid;
  }

  // --- Envío a POST /api/v1/auth/register-bakery ---
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validateForm()) {
      const firstError = form.querySelector('.field.has-error input, .field.has-error textarea');
      if (firstError) firstError.focus();
      return;
    }

    const descripcionTrim = bakeryDescInput.value.trim();
    const payload = {
      pasteleria: {
        nombre: bakeryNameInput.value.trim(),
        descripcion: descripcionTrim.length > 0 ? descripcionTrim : null,
      },
      repostera: {
        nombre: ownerNameInput.value.trim(),
        telefono: ownerPhoneInput.value.trim(),
        email: ownerEmailInput.value.trim().toLowerCase(),
        password: ownerPasswordInput.value,
      },
    };

    setLoading(true);
    hideAlert();

    try {
      const response = await fetch(`${API_BASE}/auth/register-bakery`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const apiError = data?.error;
        const message =
          apiError?.mensaje || 'No se pudo completar el registro. Intenta de nuevo.';
        showAlert(message);

        if (Array.isArray(apiError?.detalles)) {
          apiError.detalles.forEach((detail) => {
            if (detail?.campo) {
              setFieldError(detail.campo, message);
            }
          });
        }

        if (apiError?.codigo === 'EMAIL_DUPLICADO') {
          setFieldError('repostera.email', message);
          ownerEmailInput.focus();
        } else if (apiError?.codigo === 'NOMBRE_PASTELERIA_DUPLICADO') {
          setFieldError('pasteleria.nombre', message);
          bakeryNameInput.focus();
        }
        return;
      }

      renderSuccess(data);
      loadBakeries();
    } catch {
      showAlert(
        'No fue posible conectar con el servidor. Verifica que la API esté en ejecución e intenta nuevamente.'
      );
    } finally {
      setLoading(false);
    }
  });

  function renderSuccess(data) {
    const pasteleria = data?.pasteleria;
    const usuario = data?.usuario;

    document.getElementById('resBakeryName').textContent = pasteleria?.nombre ?? '';
    const descEl = document.getElementById('resBakeryDesc');
    if (pasteleria?.descripcion) {
      descEl.textContent = pasteleria.descripcion;
      descEl.hidden = false;
    } else {
      descEl.textContent = '';
      descEl.hidden = true;
    }

    document.getElementById('resBakeryMeta').textContent = `ID #${pasteleria?.id ?? '—'} · Registrada el ${formatDateEs(pasteleria?.fecha_creacion)}`;
    document.getElementById('resOwnerName').textContent = usuario?.nombre ?? '';
    document.getElementById('resOwnerContact').textContent = `${usuario?.email ?? ''} · ${usuario?.telefono ?? ''} · Rol ${usuario?.rol ?? 'REPOSTERA'}`;

    form.hidden = true;
    successView.hidden = false;
    successView.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  registerAnotherBtn.addEventListener('click', () => {
    form.reset();
    clearAllErrors();
    updateCounters();
    updatePasswordStrength();
    successView.hidden = true;
    form.hidden = false;
    bakeryNameInput.focus();
  });

  // --- Listado de pastelerías activas (GET /api/v1/pastelerias) ---
  async function loadBakeries() {
    try {
      const response = await fetch(`${API_BASE}/pastelerias?limit=6`);
      if (!response.ok) throw new Error('Error al cargar');

      const result = await response.json();
      const bakeries = Array.isArray(result?.data) ? result.data : [];
      const total = result?.paginacion?.total_registros ?? bakeries.length;

      if (total > 0) {
        bakeriesCountPill.textContent =
          total === 1 ? '1 pastelería activa' : `${total} pastelerías activas`;
        bakeriesCountPill.hidden = false;
      } else {
        bakeriesCountPill.hidden = true;
      }

      if (bakeries.length === 0) {
        bakeriesGrid.innerHTML =
          '<p class="bakeries-status">Aún no hay pastelerías registradas. ¡Sé la primera en unirte a Cacke!</p>';
        return;
      }

      bakeriesGrid.innerHTML = '';
      bakeries.forEach((bakery) => {
        const card = document.createElement('article');
        card.className = 'bakery-card';

        const initial = (bakery.nombre || 'P').trim().charAt(0).toUpperCase();

        const header = document.createElement('div');
        header.className = 'bakery-card-header';

        const avatar = document.createElement('div');
        avatar.className = 'bakery-avatar';
        avatar.setAttribute('aria-hidden', 'true');
        avatar.textContent = initial;

        const title = document.createElement('h3');
        title.textContent = bakery.nombre;

        header.appendChild(avatar);
        header.appendChild(title);

        const desc = document.createElement('p');
        desc.textContent =
          bakery.descripcion || 'Pastelería artesanal disponible en la app de Cacke.';

        const meta = document.createElement('div');
        meta.className = 'bakery-card-meta';
        meta.textContent = `En Cacke desde ${formatDateEs(bakery.fecha_creacion)}`;

        card.appendChild(header);
        card.appendChild(desc);
        card.appendChild(meta);
        bakeriesGrid.appendChild(card);
      });
    } catch {
      bakeriesCountPill.hidden = true;
      bakeriesGrid.innerHTML =
        '<p class="bakeries-status">No se pudo cargar el directorio en este momento.</p>';
    }
  }

  updateCounters();
  loadBakeries();
})();
