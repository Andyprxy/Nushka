"""Generate inactive n8n imports. No network calls."""
from pathlib import Path
import uuid,json
dest=Path(__file__).parent/'n8n'
dest.mkdir(exist_ok=True)
def uid():return str(uuid.uuid4())
for name,sql in {
 'packages':"select coalesce(jsonb_agg(to_jsonb(p) order by price),'[]'::jsonb) as packages from packages p where published",
 'departures':"select coalesce(jsonb_agg(jsonb_build_object('packageId',package_id,'date',travel_date,'available',capacity-reserved) order by travel_date),'[]'::jsonb) as departures from departures d join packages p on p.id=d.package_id where published and travel_date>=current_date",
 **{k+'/create':"select (result).* from jsonb_to_record(submit_request('"+k+"',$1::jsonb)) as result(ref text, submission uuid, persisted boolean, status text)" for k in ('booking','transport','enquiry')}
}.items():
 method='POST' if '/' in name else 'GET'
 options={'queryReplacement':'={{ [JSON.stringify($json.body)] }}'} if method=='POST' else {}
 hook={'name':'Request','id':uid(),'webhookId':uid(),'type':'n8n-nodes-base.webhook','typeVersion':2,'position':[0,0],'parameters':{'httpMethod':method,'path':'adt/'+name,'responseMode':'lastNode','responseData':'firstEntryJson','options':{}}}
 pg={'name':'Dedicated Postgres','id':uid(),'type':'n8n-nodes-base.postgres','typeVersion':2.5,'position':[280,0],'parameters':{'operation':'executeQuery','query':sql,'options':options}}
 flow={'name':'ADT staging '+method+' '+name,'active':False,'settings':{'executionOrder':'v1','saveDataSuccessExecution':'none','saveDataErrorExecution':'none','saveManualExecutions':False},'nodes':[hook,pg],'connections':{'Request':{'main':[[{'node':pg['name'],'type':'main','index':0}]]}}}
 (dest/(name.replace('/','-')+'.json')).write_text(json.dumps(flow,indent=2))
