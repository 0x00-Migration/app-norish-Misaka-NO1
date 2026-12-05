import {actions} from 'acde:actions';
actions.handle('confirm_fixture',async(args,call)=>{
  if(args?.nonce!=='norish-confirm-test-20261205')return {error:{code:'bad_args',message:'仅接受本次固定测试标记。'}};
  call.signal.throwIfAborted();
  document.getElementById('status').textContent='系统已允许执行本次夹具动作；未改变任何业务数据。';
  return {ok:true,output:{ran:true,businessDataChanged:false}};
});
