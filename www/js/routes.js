//INICIALIZAÇÃO DO F7 QUANDO DISPOSITIVO ESTÁ PRONTO
document.addEventListener('deviceready', onDeviceReady, false);
var $$ = Dom7;
var app = new Framework7({
  // App root element
  el: '#app',
  // App Name
  name: 'Meus Lembretes',
  // App id
  id: 'com.nei.lembretes',
  // Enable swipe panel - CHANGED TO FALSE as per user request
  panel: {
    swipe: false,
  },
  dialog: {
    buttonOk: 'Sim',
    buttonCancel: 'Cancelar',
  },
  // Add default routes
  routes: [
    {
      path: '/',
      url: 'index.html',
	  on: {
			pageBeforeIn: function (event, page) {
			},
			pageAfterIn: function (event, page) {
			},
			pageInit: function (event, page) {
                // initHomePage(page); // REMOVED: Handled by global listener below to avoid double init
			},
			pageBeforeRemove: function (event, page) {
			},
		  }
    },
    {
      path: '/listadetarefas/',
      url: 'listadetarefas.html',
	  on: {
			pageBeforeIn: function (event, page) {
			
			},
			pageAfterIn: function (event, page) {
			
			},
			pageInit: function (event, page) {
                // RENDER SUMMARY PAGE
				var taskStore = {};
                try {
                    var stored = localStorage.getItem('taskStore');
                    if (stored) {
                        taskStore = JSON.parse(stored);
                    }
                } catch (e) { console.error(e); }
                
                // Collect AND sort all tasks
                var allTasks = [];
                // Format for display date: "Segunda-feira, 29 de Dezembro de 2025"
                var weekDaysFull = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
                var months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

                for (var dateKey in taskStore) {
                    var tasks = taskStore[dateKey];
                    if(tasks && tasks.length > 0){
                        // Parse dateKey to Date object
                        var parts = dateKey.split('-');
                        var d = new Date(parts[0], parts[1]-1, parts[2]);
                        
                        var displayDate = weekDaysFull[d.getDay()] + ', ' + d.getDate() + ' de ' + months[d.getMonth()] + ' de ' + d.getFullYear();
                        
                        tasks.forEach(function(task, idx){
                            // Handle if somehow string but migration should have happened
                            var taskObj = (typeof task === 'string') ? { id: Date.now()+idx, text: task, summary: '' } : task;
                            allTasks.push({
                                dateKey: dateKey,
                                index: idx,
                                displayDate: displayDate,
                                timestamp: d.getTime(), // For sorting
                                ...taskObj // id, text, summary
                            });
                        });
                    }
                }
                
                // SORT ALL TASKS CHRONOLOGICALLY
                allTasks.sort(function(a, b) {
                    return a.timestamp - b.timestamp;
                });
                
                // Limit to 10
                var displayTasks = allTasks.slice(0, 10);
                
                // TARGET THE NEW CONTAINER ID
                var container = $$('#task-list-destination');
                
                if (displayTasks.length === 0) {
                     // SHOW CREATIVE EMPTY STATE
                     var emptyHtml = `
                        <div class="lt-central" style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; margin-top:20px;">
                            <div class="lt-icone-central" style="margin-bottom:20px;">
                                <i class="mdi mdi-checkbox-multiple-marked-circle-outline" style="font-size:80px; color:#2d6cdf; opacity:0.8;"></i>
                            </div>
                            <div class="lt-tudo-limpo" style="font-size:22px; font-weight:bold; color:#fff; margin-bottom:15px; text-align:center;">Sua mente está livre!</div>
                            <div class="lt-sem-tarefas" style="color:#8faec5; text-align:center; font-size:16px; line-height:1.5;">
                                Nenhun resumo pendente por enquanto.<br>
                                Que tal aproveitar para relaxar ou<br>planejar sua próxima grande conquista?
                            </div>
                        </div>
                     `;
                     container.html(emptyHtml);
                } else {
                    var listHtml = '<div class="block" style="margin-top:0;">';
                    displayTasks.forEach(function(item) {
                       listHtml += `
                        <div class="task-summary-card">
                            <div class="task-summary-date">${item.displayDate}</div>
                            <div class="task-summary-title">${item.text}</div>
                            <textarea class="task-summary-input" placeholder="Escreva um resumo..." data-datekey="${item.dateKey}" data-index="${item.index}">${item.summary || ''}</textarea>
                        </div>
                       `; 
                    });
                    listHtml += '</div>';
                    container.html(listHtml);
                    
                    // Attach Input Listeners for Saving Summary
                    $$('.task-summary-input').on('input', function() {
                        var val = $$(this).val();
                        var dKey = $$(this).attr('data-datekey');
                        var idx = $$(this).attr('data-index');
                        
                         var currentStore = JSON.parse(localStorage.getItem('taskStore') || '{}');
                         if(currentStore[dKey] && currentStore[dKey][idx]) {
                             if(typeof currentStore[dKey][idx] === 'string') {
                                 // rare edge case if migration failed
                                 currentStore[dKey][idx] = { id: Date.now(), text: currentStore[dKey][idx], summary: val };
                             } else {
                                 currentStore[dKey][idx].summary = val;
                             }
                             localStorage.setItem('taskStore', JSON.stringify(currentStore));
                         }
                    });
                }

			},
			pageBeforeRemove: function (event, page) {
			
			},
		  }
    },
    {
      path: '/notificacoes/',
      url: 'notificacoes.html',
	  on: {
			pageBeforeIn: function (event, page) {
			    // Refresh notifications view on enter
			},
			pageAfterIn: function (event, page) {
			},
			pageInit: function (event, page) {
                // RENDER UPCOMING NOTIFICATION SCHEDULE AS CARDS
                var taskStore = JSON.parse(localStorage.getItem('taskStore') || '{}');
                var now = new Date();
                var todayPure = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                
                var upcoming = [];
                var months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
                
                for (var dKey in taskStore) {
                     var parts = dKey.split('-');
                     var taskDate = new Date(parts[0], parts[1]-1, parts[2]);
                     var tMidnight = new Date(taskDate); tMidnight.setHours(0,0,0,0);
                     
                     // Diff
                     var diffTime = tMidnight - todayPure; 
                     var diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
                     
                     var tasks = taskStore[dKey];
                     tasks.forEach(function(t){
                         // Even if completed, user might want to see? 
                         // Usually notifications stop when completed. User said "3 days before... until marked concluded".
                         // So we only show Active (incomplete) tasks.
                         if(!t.completed) {
                             if(diffDays >= 0) {
                                  // Determine the "Message" the user will see
                                  // User wants to see "what will be said"
                                  var notificationMsg = "";
                                  var headerStatus = "";
                                  
                                  // Simulation logic copy
                                  if (diffDays > 3) {
                                      notificationMsg = "Faltam " + diffDays + " dias para este compromisso.";
                                      headerStatus = "Agendado";
                                  } else if (diffDays === 3 || diffDays === 1) {
                                      notificationMsg = "Você tem um compromisso chegando! (" + diffDays + " dias restantes)";
                                      headerStatus = "Alertando Hoje";
                                  } else if (diffDays === 2) {
                                      notificationMsg = "Faltam 2 dias.";
                                      headerStatus = "Agendado";
                                  } else if (diffDays === 0) {
                                      notificationMsg = "Hoje é o dia! Não esqueça.";
                                      headerStatus = "Urgente";
                                  }
                                  
                                  upcoming.push({
                                      title: t.text,
                                      msg: notificationMsg,
                                      dateStr: tMidnight.getDate() + ' de ' + months[tMidnight.getMonth()],
                                      status: headerStatus,
                                      diff: diffDays
                                  });
                             }
                         }
                     });
                }
                
                // Sort by urgency
                upcoming.sort(function(a,b) { return a.diff - b.diff; });
                
                var container = $$('.page-content', page.el);
                // Preserve Footer
                var footer = container.find('.footer-text');
                
                var contentHtml = '';
                
                if(upcoming.length === 0) {
                    contentHtml = `
                    <div class="block text-align-center" style="margin-top: 50px;">
                         <i class="mdi mdi-bell-off" style="font-size: 64px; color: #8faec5; opacity: 0.5;"></i>
                         <p style="color: #fff; font-size: 18px; font-weight: bold; margin-top: 20px;">Nenhuma notificação</p>
                         <p style="color: #8faec5;">Seus próximos lembretes aparecerão aqui automaticamente conforme se aproximam.</p>
                    </div>`;
                } else {
                    // Render Cards
                    contentHtml += '<div class="block-title" style="color:#fff; margin-top:20px; padding-left:16px;">Próximas Notificações</div>';
                    
                    upcoming.forEach(function(item) {
                        // Card Style
                        var borderCol = "#2d6cdf"; // Default Blue for all others (Standardized)
                        if(item.diff === 0) borderCol = "#ef5350"; // Red border for today
                        else if(item.diff <= 3) borderCol = "#ffb74d"; // Orange for upcoming
                        
                        contentHtml += `
                        <div class="card" style="background: #1e2336; border: 1px solid ${borderCol}; border-radius: 8px;">
                            <div class="card-header" style="color: #fff; font-weight: bold; font-size: 16px; border-bottom: 1px solid rgba(255,255,255,0.05);">
                                ${item.title}
                                <span style="font-size: 12px; font-weight: normal; color: #8faec5;">${item.dateStr}</span>
                            </div>
                            <div class="card-content card-content-padding" style="color: #a0a0a0;">
                                ${item.msg}
                            </div>
                            <div class="card-footer" style="border-top: 1px solid rgba(255,255,255,0.05); min-height: 30px; padding: 5px 15px;">
                                <span style="font-size: 11px; color: #8faec5;">Status: ${item.status}</span>
                            </div>
                        </div>
                        `;
                    });
                }
                
                // Clear and Rebuild
                container.html('');
                container.append(contentHtml);
                container.append(footer); // Add footer back
                
			},
			pageBeforeRemove: function (event, page) {
			
			},
		  }
    },
  ],
  // ... other parameters
});

//EVENTO PARA SABER O ITEM DO MENU ATUAL
app.on('routeChange', function (route) {

  var currentRoute = route.url;
  console.log(currentRoute);
  document.querySelectorAll('.item-panel').forEach(function (el) {
    el.classList.remove('active');
  });
  var targetEl = document.querySelector('.item-panel[href="' + currentRoute + '"]');
  if (targetEl) {
    targetEl.classList.add('active');
  }
});



function onDeviceReady() {
  //Quando estiver rodando no celular
  // O mainView já é criado globalmente ao final do arquivo para funcionar em todas as plataformas

  //COMANDO PARA "OUVIR" O BOTAO VOLTAR NATIVO DO ANDROID 	
  document.addEventListener("backbutton", function (e) {

    if (mainView.router.currentRoute.path === '/') {
      e.preventDefault();
      app.dialog.confirm('Deseja sair do aplicativo?', function () {
        navigator.app.exitApp();
      });
    } else {
      e.preventDefault();
      mainView.router.back({ force: true });
    }
  }, false);
  
  // Removed immediate triggerAllNotifications call to prevent double init on startup
  // triggerAllNotifications();

  // Request Notification Permission (Android 13+)
  if (window.cordova && cordova.plugins && cordova.plugins.notification && cordova.plugins.notification.local) {
      cordova.plugins.notification.local.requestPermission(function (granted) {
          console.log('Permission has been granted: ' + granted);
          // Initial schedule
          triggerAllNotifications();
      });
  }
}

// --- NOTIFICATION MASTER TRIGGER ---
function triggerAllNotifications() {
    checkNotifications();
    scheduleSystemNotifications();
}

// --- SYSTEM NOTIFICATION SCHEDULING ---
function scheduleSystemNotifications() {
    if (!window.cordova || !cordova.plugins || !cordova.plugins.notification || !cordova.plugins.notification.local) return;

    var taskStore = JSON.parse(localStorage.getItem('taskStore') || '{}');
    var now = new Date();
    
    // 1. Cancel all previous notifications before re-scheduling
    cordova.plugins.notification.local.cancelAll(function() {
        var notifications = [];
        var idIncrement = 1;

        for (var dateKey in taskStore) {
            var parts = dateKey.split('-');
            var taskDate = new Date(parts[0], parts[1]-1, parts[2]);
            var tMidnight = new Date(taskDate); tMidnight.setHours(0,0,0,0);
            
            var tasks = taskStore[dateKey];
            tasks.forEach(function(task) {
                if (task.completed) return;

                // Dates to notify: D-3, D-1, D
                var offsets = [3, 1, 0];
                
                // Slots defined by user: 07:00 to 20:00
                // We split into 3 ranges to ensure 3 notifications per day
                var timeSlots = [
                    { startH: 7, startM: 0, endH: 11, endM: 30 },  // Morning
                    { startH: 12, startM: 30, endH: 16, endM: 30 }, // Afternoon
                    { startH: 17, startM: 30, endH: 20, endM: 0 }   // Evening
                ];
                
                offsets.forEach(function(offset) {
                    var notifyDate = new Date(tMidnight);
                    notifyDate.setDate(notifyDate.getDate() - offset);
                    
                    timeSlots.forEach(function(slot, slotIdx) {
                        // Generate a deterministic but "random-looking" time based on taskId and date
                        // This ensures that for a specific task on a specific day, the time doesn't jump 
                        // every time the user opens the app, but is different for different tasks.
                        var seed = (task.id % 1000) + offset + slotIdx;
                        var randomMinuteTotal = Math.floor((Math.abs(Math.sin(seed) * 10000)) % 1); // Simple pseudo-random helper
                        
                        // Range in minutes
                        var startTotal = slot.startH * 60 + slot.startM;
                        var endTotal = slot.endH * 60 + slot.endM;
                        var range = endTotal - startTotal;
                        
                        // Use actual Math.random() if the user prefers "truly" random behavior on every sync,
                        // but usually stable random is better for battery/system. 
                        // However, to keep it simple and truly "random" as implied:
                        var randomOffset = Math.floor(Math.random() * range);
                        var finalMinutes = startTotal + randomOffset;
                        
                        var hour = Math.floor(finalMinutes / 60);
                        var minute = finalMinutes % 60;

                        var scheduledTime = new Date(notifyDate);
                        scheduledTime.setHours(hour, minute, 0, 0);

                        // Only schedule if it's in the future
                        if (scheduledTime > now) {
                            var title = (offset === 0) ? "HOJE É O DIA!" : "Lembrete: Faltam " + offset + " dia(s)";
                            var text = task.text;

                            notifications.push({
                                id: idIncrement++, // Unique ID for each scheduled notification
                                title: title,
                                text: text,
                                trigger: { at: scheduledTime },
                                foreground: true,
                                priority: 2,
                                smallIcon: 'res://icon',
                                actions: [
                                    { id: 'ack', title: 'Entendi', launch: false }
                                ]
                            });
                        }
                    });
                });
            });
        }

        if (notifications.length > 0) {
            cordova.plugins.notification.local.schedule(notifications);
        }
    });
}

// --- NOTIFICATION LOGIC ---
var isDialogOpen = false; // Flag to prevent multiple dialogs
function checkNotifications() {
    if (isDialogOpen) return; // Don't trigger if one is already open
    var taskStore = JSON.parse(localStorage.getItem('taskStore') || '{}');
    var history = JSON.parse(localStorage.getItem('notificationHistory') || '{}');
    var now = new Date();
    var currentHour = now.getHours();
    var todayPure = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    // Define Slots
    // Slot 1: 07h-12h, Slot 2: 12h-17h, Slot 3: 17h-20h
    var slot = 0;
    if (currentHour >= 7 && currentHour < 12) slot = 1;
    else if (currentHour >= 12 && currentHour < 17) slot = 2;
    else if (currentHour >= 17 && currentHour <= 20) slot = 3;

    for (var dateKey in taskStore) {
        var parts = dateKey.split('-');
        var taskDate = new Date(parts[0], parts[1]-1, parts[2]);
        var tMidnight = new Date(taskDate); tMidnight.setHours(0,0,0,0);
        
        var diffTime = tMidnight - todayPure;
        var diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

        var tasks = taskStore[dateKey];
        tasks.forEach(function(task, index) {
            // Only notify if NOT completed
            if (task.completed) return;

            var historyKey = 'task_' + task.id + '_day' + diffDays + '_slot' + slot;
            
            // Logic for D-3 and D-1
            if ((diffDays === 3 || diffDays === 1) && slot > 0) {
                if (!history[historyKey]) {
                    showNotificationDialog(task, diffDays, historyKey);
                }
            }
            // Logic for Day D (Persistent Alert)
            else if (diffDays === 0) {
                // For day D, we show it on every refresh/init until marked resolved
                // We don't save to history to keep it persistent as requested
                showNotificationDialog(task, 0);
            }
        });
    }
}

function showNotificationDialog(task, diffDays, historyKey) {
    var title = "Meus Lembretes"; // Use the app name as title
    var text = "";
    
    // Logo HTML for the dialog
    var logoHtml = '<div style="text-align: center; margin-bottom: 20px;">' +
                   '<img src="img/logo.png" style="height: 60px; filter: brightness(1.5);">' +
                   '</div>';

    if (diffDays > 0) {
        text = logoHtml + 
               '<div style="text-align: center; color: #fff;">' +
               'Você tem um compromisso agendado:<br><br>' +
               '<span style="font-size: 18px; font-weight: bold; color: #3b82f6;">' + task.text + '</span><br><br>' +
               '<span style="color: #8faec5;">Faltam ' + diffDays + ' dia(s).</span>' +
               '</div>';
    } else {
        text = logoHtml +
               '<div style="text-align: center; color: #fff;">' +
               '<span style="font-size: 20px; font-weight: bold; color: #ef5350;">HOJE É O DIA!</span><br><br>' +
               'Não esqueça do seu compromisso:<br>' +
               '<span style="font-size: 18px; font-weight: bold; color: #3b82f6;">' + task.text + '</span><br><br>' +
               '<span style="color: #8faec5; font-size: 13px;">Por favor, marque como resolvido no App assim que concluir.</span>' +
               '</div>';
    }

    isDialogOpen = true;
    app.dialog.create({
        cssClass: 'dialog-custom-dark',
        title: title,
        text: text,
        buttons: [{
            text: 'OK, Entendi',
            bold: true,
            onClick: function() {
                if (historyKey) {
                    var history = JSON.parse(localStorage.getItem('notificationHistory') || '{}');
                    history[historyKey] = true;
                    localStorage.setItem('notificationHistory', JSON.stringify(history));
                }
            }
        }],
        on: {
            closed: function() {
                isDialogOpen = false;
            }
        }
    }).open();
}


// --- GLOBAL INIT LOGIC FOR HOME PAGE ---
// Failsafe to ensure initHomePage is called
$$(document).on('page:init', '.page[data-name="index"]', function (e, page) {
    initHomePage(page);
});

// Explicit Initialization function
function initHomePage(page) {
    // --- BADGE HELPER FUNCTION ---
    function updateNotificationBadge() {
        var taskStore = JSON.parse(localStorage.getItem('taskStore') || '{}');
        var now = new Date();
        var todayPure = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        
        var count = 0;
        
        for (var dKey in taskStore) {
                var parts = dKey.split('-');
                var taskDate = new Date(parts[0], parts[1]-1, parts[2]);
                var tMidnight = new Date(taskDate); tMidnight.setHours(0,0,0,0);
                
                var diffTime = tMidnight - todayPure; 
                var diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
                
                var tasks = taskStore[dKey];
                tasks.forEach(function(t){
                    if(!t.completed) {
                        count++;
                    }
                });
        }
        
        $$('#notification-badge').text(count);
    }
    window.updateNotificationBadge = updateNotificationBadge;
    updateNotificationBadge();


    var taskStore = {};
    try {
        var stored = localStorage.getItem('taskStore');
        if (stored) {
            taskStore = JSON.parse(stored);
            
            // Migration logic
            var migrated = false;
            for (var date in taskStore) {
                if (Array.isArray(taskStore[date])) {
                    taskStore[date] = taskStore[date].map(function(item) {
                        if (typeof item === 'string') {
                            migrated = true;
                            return {
                                id: Date.now() + Math.random(), 
                                text: item,
                                summary: '',
                                completed: false
                            };
                        } else if (typeof item === 'object' && !('completed' in item)) {
                            item.completed = false;
                            migrated = true;
                            return item;
                        }
                        return item;
                    });
                }
            }
            if (migrated) {
                localStorage.setItem('taskStore', JSON.stringify(taskStore));
            }
        }
    } catch (e) {
        console.error('Error loading tasks', e);
    }

    // Calendar Helpers
    var now = new Date();
    var months = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
    var days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'];
    var weekDaysFull = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    
    var selectedDate = new Date(); // Keep track of selected date

    // Update the Main View based on selected date and tasks
    function updateDayView(date) {
        var dateKey = date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate();
        var tasks = taskStore[dateKey] || [];

        // Update Header
        $$('#current-day-title').text(weekDaysFull[date.getDay()] + ', ' + date.getDate());
        
        if (tasks.length > 0) {
            // Show Tasks
            $$('#pending-tasks-subtitle').text('Você tem ' + tasks.length + ' tarefa(s) pendentes');
            $$('#empty-view-container').hide();
            $$('#task-list-container').show();
            
            var taskHtml = '';
            tasks.forEach(function(task, index) {
                var taskText = typeof task === 'object' ? task.text : task;
                var isCompleted = (typeof task === 'object' && task.completed);
                
                var completedClass = isCompleted ? 'task-completed' : '';
                var checkIconColor = isCompleted ? '#4cd964' : '#8faec5'; 
                var checkIcon = isCompleted ? 'mdi-check-circle' : 'mdi-checkbox-blank-circle-outline';
                
                // FIXED LAYOUT for Check Button
                taskHtml += `
                <li class="item-content ${completedClass}">
                    <div class="item-inner" style="display: flex; align-items: center; padding-top: 10px; padding-bottom: 10px;">
                        <!-- Complete Button (Left) -->
                        <a href="#" class="link task-action-btn toggle-complete-btn" data-datekey="${dateKey}" data-index="${index}" style="margin-right: 15px;">
                            <i class="icon mdi ${checkIcon} icon-check" style="color: ${checkIconColor}; font-size: 28px;"></i>
                        </a>
                        
                        <div class="item-title" style="color: #fff; font-size: 16px; flex: 1; white-space: normal; overflow: visible;">${taskText}</div>
                        
                        <!-- Delete Button (Right) -->
                        <a href="#" class="link task-action-btn delete-task-btn" data-datekey="${dateKey}" data-index="${index}" style="margin-left: 10px;">
                            <i class="icon mdi mdi-delete" style="color: #ef5350; font-size: 24px;"></i>
                        </a>
                    </div>
                </li>
                `;
            });
            $$('#task-list-ul').html(taskHtml);
            
            // Handler: Toggle Complete
            $$('.toggle-complete-btn').on('click', function(e) {
                var idx = $$(this).attr('data-index');
                var dKey = $$(this).attr('data-datekey');
                
                if (taskStore[dKey] && taskStore[dKey][idx]) {
                    taskStore[dKey][idx].completed = !taskStore[dKey][idx].completed;
                    localStorage.setItem('taskStore', JSON.stringify(taskStore));
                    updateDayView(date);
                    renderCalendar(date); 
                    updateNotificationBadge();
                    triggerAllNotifications(); // Re-check all
                }
            });


            // Attach Event Listeners to Delete Buttons
            $$('.delete-task-btn').on('click', function(e) {
                var idx = $$(this).attr('data-index');
                var dKey = $$(this).attr('data-datekey');
                
                app.dialog.create({
                    cssClass: 'dialog-custom-dark',
                    title: 'Confirmação',
                    text: 'Tem certeza que deseja excluir este lembrete?',
                    buttons: [
                        { text: 'Não' },
                        {
                            text: 'Sim',
                            onClick: function() {
                                if (taskStore[dKey]) {
                                    taskStore[dKey].splice(idx, 1);
                                    if (taskStore[dKey].length === 0) {
                                        delete taskStore[dKey];
                                    }
                                    localStorage.setItem('taskStore', JSON.stringify(taskStore));
                                    
                                    app.dialog.create({
                                        cssClass: 'dialog-custom-dark',
                                        title: 'Sucesso',
                                        text: 'Lembrete excluído com sucesso.',
                                        buttons: [{ text: 'OK' }]
                                    }).open();

                                    updateDayView(date);
                                    renderCalendar(date); 
                                    updateNotificationBadge();
                                    triggerAllNotifications();
                                }
                            }
                        }
                    ]
                }).open();
            });

        } else {
            // Show Empty State
            $$('#pending-tasks-subtitle').text('Você tem 0 tarefas pendentes');
            $$('#task-list-container').hide();
            $$('#empty-view-container').show();
        }
    }

    function renderCalendar(date) {
        $$('#calendar-month-display').text(months[date.getMonth()] + ' ' + date.getFullYear());
        
        var year = date.getFullYear();
        var month = date.getMonth();
            var daysInMonth = new Date(year, month + 1, 0).getDate();
            
            var stripHtml = '';
            for (var i = 1; i <= daysInMonth; i++) {
            var d = new Date(year, month, i);
            var dKey = year + '-' + (month + 1) + '-' + i;
            
            var isSelected = (d.toDateString() === selectedDate.toDateString());
            var hasTasks = (taskStore[dKey] && taskStore[dKey].length > 0);
            
            // Check if any active task
            var hasActive = false;
            if(hasTasks){
                 taskStore[dKey].forEach(function(t){ if(!t.completed) hasActive=true; });
            }

            var isActive = isSelected || hasActive; // Highlight if selected OR has active tasks
            var activeClass = isActive ? 'active' : '';
            var opacityStyle = isActive ? '' : 'style="opacity: 0.5;"';
            
            // Dot only for active
            var dotHtml = hasActive ? '<div class="dot"></div>' : '';
            
            stripHtml += `
            <div class="day-card ${activeClass}" ${opacityStyle} data-date="${d.toISOString()}" id="day-${i}">
                <div class="calendar-day-name">${days[d.getDay()]}</div>
                <div class="calendar-day-number">${i}</div>
                ${dotHtml}
            </div>
            `;
        }
        $$('#calendar-strip').html(stripHtml);
        
        if ($$('.day-card.active').length > 0) {
            setTimeout(function(){
                var dayId = '#day-' + selectedDate.getDate();
                var activeEl = $$(dayId)[0];
                var container = document.getElementById('calendar-strip');
                if(activeEl && container) {
                    var scrollLeft = activeEl.offsetLeft - (container.clientWidth / 2) + (activeEl.clientWidth / 2);
                    $(container).animate({scrollLeft: scrollLeft}, 300);
                }
            }, 100);
        }


    }

    // Initial Render
    selectedDate = new Date(now);
    renderCalendar(selectedDate);
    updateDayView(selectedDate);

    // Navigation Events (using .off() to prevent duplicates)
    $$('#calendar-prev').off('click').on('click', function (e) {
        e.preventDefault();
        selectedDate.setMonth(selectedDate.getMonth() - 1);
        selectedDate.setDate(1);
        selectedDate.setMonth(selectedDate.getMonth() + 1);
        selectedDate.setDate(0);
        renderCalendar(selectedDate);
        updateDayView(selectedDate);
    });

    $$('#calendar-next').off('click').on('click', function (e) {
        e.preventDefault();
        selectedDate.setMonth(selectedDate.getMonth() + 1);
        selectedDate.setDate(1); 
        renderCalendar(selectedDate);
        updateDayView(selectedDate);
    });

    // --- REFACTORED CALENDAR CLICK HANDLER ---
    // Single delegated listener for all day cards
    $$('#calendar-strip').on('click', '.day-card', function () {
        var rawDate = $$(this).attr('data-date');
        if (rawDate) {
            selectedDate = new Date(rawDate);
            renderCalendar(selectedDate); 
            updateDayView(selectedDate);
        }
    });

    // FAB Dialog (using .off() to prevent duplicates)
    $$('.fab-open-task').off('click').on('click', function () {
        var dialog = app.dialog.create({
            cssClass: 'dialog-custom-dark',
            title: 'Nova Tarefa',
            text: 'O que você precisa fazer hoje?',
            content: '<div class="dialog-input-field item-input"><div class="item-input-wrap"><input type="text" class="dialog-input" placeholder="Digite sua tarefa" autofocus></div></div>',
            buttons: [
                {
                    text: 'Cancelar',
                    onClick: function () {
                        app.dialog.close(); 
                    }
                },
                {
                    text: 'Adicionar',
                    bold: true,
                    onClick: function (d) {
                        var taskText = $$(d.el).find('.dialog-input').val();
                        if (taskText && taskText.trim() !== "") {
                            // Capture the date immediately
                            var y = selectedDate.getFullYear();
                            var m = selectedDate.getMonth() + 1;
                            var day = selectedDate.getDate();
                            var dateKey = y + '-' + m + '-' + day;
                            
                            if (!taskStore[dateKey]) taskStore[dateKey] = [];
                            
                            taskStore[dateKey].push({
                                id: Date.now(),
                                text: taskText.trim(),
                                summary: '',
                                completed: false
                            });
                            
                            localStorage.setItem('taskStore', JSON.stringify(taskStore));
                            
                            // Close dialog IMMEDIATELY
                            app.dialog.close();

                            // Visual Feedback
                            app.toast.create({
                                text: 'Tarefa agendada: ' + day + '/' + m,
                                position: 'center',
                                closeTimeout: 1500,
                            }).open();

                            // Update UI
                            updateDayView(selectedDate);
                            renderCalendar(selectedDate); 
                            updateNotificationBadge();
                            triggerAllNotifications();
                        } else {
                            app.dialog.close();
                        }
                    }
                }
            ]
        });
        dialog.open();
    });
    
    // EXIT BUTTON LOGIC
    $$('#btn-sair-app').on('click', function(e) {
        e.preventDefault();
        app.dialog.create({
            cssClass: 'dialog-custom-dark',
            title: 'Confirmação',
            text: 'Deseja realmente sair do aplicativo?',
            buttons: [
                { text: 'Não' },
                {
                    text: 'Sim',
                    onClick: function() {
                        if(navigator.app){
                            navigator.app.exitApp();
                        } else if(navigator.device){
                            navigator.device.exitApp();
                        } else {
                            console.log("Exit app simulated");
                        }
                    }
                }
            ]
        }).open();
    });

    // Final check on home page init - Removed to prevent double triggers
    // triggerAllNotifications();
}

// Para testes locais e produção (PC/Tablet/Mobile)
// INICIALIZADO AO FINAL PARA GARANTIR QUE OS CODIGOS ACIMA ESTEJAM PRONTOS
var mainView = app.views.create('.view-main', { url: '/' });
