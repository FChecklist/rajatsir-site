// Project RAJATSIR | Change CHG-RAJATSIR-20270102-001 | 2 Jan 2027 | RS-17: script of /api/owner/screen.
// The key is sent once per press in the Authorization header. It is not saved in the browser and never put in the address.
;(function () {
  var form = document.getElementById('f')
  var key = document.getElementById('k')
  var msg = document.getElementById('msg')
  var list = document.getElementById('list')

  // textContent only: what a booker typed must never be read as HTML.
  function line(parent, text) {
    var p = document.createElement('div')
    p.textContent = text
    parent.appendChild(p)
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault()
    list.textContent = ''
    msg.textContent = 'Loading...'
    fetch('/api/owner/bookings', { headers: { Authorization: 'Bearer ' + key.value.trim() }, cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('refused')
        return r.json()
      })
      .then(function (data) {
        var rows = data.bookings || []
        msg.textContent = rows.length ? rows.length + ' coming booking(s), from ' + data.from + '.' : 'No coming bookings from ' + data.from + '.'
        rows.forEach(function (b) {
          var li = document.createElement('li')
          line(li, b.slot_date + ' ' + b.slot_time + ' | booking ' + b.ref)
          line(li, b.name + ' | ' + b.mobile + ' | ' + b.email)
          line(li, b.purpose)
          line(li, 'Payment: ' + ((b.payment && b.payment.status) || 'unpaid').replace('_', ' '))
          list.appendChild(li)
        })
      })
      .catch(function () {
        msg.textContent = 'The list could not be opened. Check the key and try again.'
      })
  })
})()
