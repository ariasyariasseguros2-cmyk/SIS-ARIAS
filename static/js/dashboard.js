// Guardar estado previo en caso de errores
window.addEventListener('error', function(ev){
    console.error('Global JS error caught:', ev.error || ev.message, ev);
});
window.addEventListener('unhandledrejection', function(ev){
    console.error('Unhandled promise rejection:', ev.reason);
});

document.addEventListener('DOMContentLoaded', () => {
    try {
        async function copyText(text) {
            const value = String(text || '').trim();
            if (!value) return false;
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(value);
                return true;
            }
            const ta = document.createElement('textarea');
            ta.value = value;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(ta);
            return ok;
        }

        const { months = [], totals = [], title = 'Total Pólizas' } = window.chartData || {};

        const ctx = document.getElementById('renewalsChart');
        if (!window.currentPage && ctx && months.length && totals.length) {
             new Chart(ctx, {
                 type: 'bar',
                 data: {
                     labels: months,
                     datasets: [{
                         label: 'Total Pólizas',
                         data: totals,
                         backgroundColor: '#7bd2c6',
                         borderColor: '#54b6a9',
                         borderWidth: 1,
                         borderRadius: 6,
                     }]
                 },
                 options: {
                     responsive: true,
                     scales: { y: { beginAtZero: true, ticks: { stepSize: 200 } } },
                     plugins: { legend: { display: true }, title: { display: true, text: title } }
                 }
             });
        }

        // Toggle de submenús en sidebar
        document.querySelectorAll('.group-toggle').forEach(btn => {
            const li = btn.closest('.nav-group');
            btn.addEventListener('click', (e) => {
                e.stopPropagation(); // Prevenir que el click se propague al documento
                const isOpen = li.classList.contains('open');
                
                // Cerrar otros grupos
                document.querySelectorAll('.nav-group.open').forEach(g => {
                    if (g !== li) g.classList.remove('open', 'active-group');
                });

                if (isOpen) {
                    li.classList.remove('open', 'active-group');
                } else {
                    li.classList.add('open', 'active-group');
                }
            });
        });

        // Cerrar menús al hacer click fuera
        document.addEventListener('click', (e) => {
            // Si el click no es dentro de un nav-group ni es un group-toggle
            if (!e.target.closest('.nav-group') && !e.target.closest('.group-toggle')) {
                document.querySelectorAll('.nav-group.open').forEach(g => {
                    g.classList.remove('open', 'active-group');
                });
            }
        });

        // Marcar activo y abrir grupo según currentPage
        (function markActive() {
            const page = window.currentPage || '';
            if (!page) return;
            // Buscar en todo el sidebar, no solo submenús
            const link = document.querySelector(`.sidebar a[data-page="${page}"]`);
            if (link) {
                link.classList.add('active');
                // El LI directo (puede ser item de lista principal o de submenu)
                const li = link.closest('li');
                if (li) li.classList.add('active');

                // Si está dentro de un submenú, activar el grupo padre
                const group = link.closest('.nav-group');
                if (group) {
                    group.classList.add('active-group');
                }
            }
        })();

        document.addEventListener('click', (e) => {
            try {
                const copyBtn = e.target.closest('.btn-copy-poliza');
                if (copyBtn) {
                    e.preventDefault();
                    e.stopPropagation();
                    const poliza = copyBtn.getAttribute('data-poliza') || '';
                    const original = copyBtn.innerHTML;
                    copyText(poliza)
                        .then((ok) => {
                            copyBtn.innerHTML = ok ? '<i class="bi bi-check2"></i>' : '<i class="bi bi-x-lg"></i>';
                            copyBtn.title = ok ? 'Copiado' : 'No se pudo copiar';
                        })
                        .catch(() => {
                            copyBtn.innerHTML = '<i class="bi bi-x-lg"></i>';
                            copyBtn.title = 'No se pudo copiar';
                        })
                        .finally(() => {
                            setTimeout(() => {
                                copyBtn.innerHTML = original;
                                copyBtn.title = 'Copiar numero de poliza';
                            }, 1200);
                        });
                    return;
                }

                const a = e.target.closest('a[data-page]');
                if (!a) return;
                const href = a.href;
                if (!href) return;

                e.preventDefault();

                if (location.href === href) {
                    // El listado puede estar filtrado por AJAX sin cambiar la URL.
                    if (['listado-poliza', 'clientes'].includes(a.dataset.page)) {
                        location.reload();
                    }
                    return;
                }

                document.querySelectorAll('.nav-group.open').forEach(g => {
                    g.classList.remove('open');
                });

                location.href = href;
            } catch (err) {
                console.error('nav fallback error', err);
            }
        });

    } catch (err) {
        console.error('dashboard init error', err);
    }
});
