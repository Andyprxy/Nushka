const enquiry = document.createElement('dialog');
enquiry.setAttribute('aria-labelledby','enquiry-title');
const liveEnquiry = NUSHKA.environment === 'live' && NUSHKA.features.enquiries;
enquiry.innerHTML = '<div class="modalhead"><h2 id="enquiry-title">Table enquiry</h2><button class="close" aria-label="Close enquiry">×</button></div><p>'+ (liveEnquiry?'Share your plans with the team. A booking requires confirmation.':'Pitch preview · Use fictional details to try the form. Nothing is sent.')+'</p><form><label>Your name<input name="name" required maxlength="90"></label><label>Email address<input name="email" type="email" required maxlength="150"></label><div class="pair"><label>Preferred date<input name="date" type="date" required></label><label>Arrival time<input name="time" type="time" required></label></div><div class="pair"><label>Guests<input name="guests" type="number" min="1" max="500" value="2" required></label><label>Experience<select name="experience"></select></label></div><label>Special requests<textarea rows="2" maxlength="1000" name="notes"></textarea></label><button class="btn">'+(liveEnquiry?'Send enquiry':'Preview enquiry')+'</button></form><p role="status"></p>';
document.body.append(enquiry);
const form = enquiry.querySelector('form'), message = enquiry.querySelector('[role=status]');
const choices = {'':'Bistro table',pods:'Private dining pod','special-occasions':'Special occasion','pamper-pod':'Pamper pod',events:'Christmas Eve dinner'};
Object.values(choices).forEach(name => form.experience.add(new Option(name,name)));
let submissionId;
document.querySelectorAll('[data-enquire]').forEach(button => button.onclick = () => {
  const today = new Date();
  form.date.min = new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Johannesburg'}).format(today);
  if (!form.date.value) form.experience.value = choices[document.body.dataset.page] || choices[''];
  enquiry.showModal();
});
form.addEventListener('input',()=>{submissionId = undefined;message.textContent='';});
enquiry.querySelector('.close').onclick = () => enquiry.close();
form.onsubmit = async event => {
  event.preventDefault();
  const button = form.querySelector('button');
  const payload = Object.fromEntries(new FormData(form));
  payload.guests = Number(payload.guests);
  button.disabled = true;
  try {
    if(liveEnquiry) {
      submissionId = submissionId || newSubmissionId();
      await api.request('reservation',{method:'POST',body:{...payload,submissionId}});
      message.textContent='Enquiry received. The team will confirm availability separately.';
      form.reset(); submissionId=undefined;
    } else {
      message.textContent='Preview ready · '+payload.experience+' for '+payload.guests+' on '+payload.date+' at '+payload.time+'. No enquiry has been sent.';
    }
  } catch(error) {message.textContent=error.message+' Your details are still here.';}
  finally {button.disabled=false;}
};
if (NUSHKA.environment === 'live' && NUSHKA.features.whatsapp && /^[1-9]\d{7,14}$/.test(NUSHKA.whatsappNumber)) {
  const link=document.createElement('a');link.className='underline';link.textContent='Enquire on WhatsApp ↗';link.href='https://wa.me/'+NUSHKA.whatsappNumber+'?text='+encodeURIComponent('Hello Nushka’s, I would like to enquire about a table.');enquiry.append(link);
}
