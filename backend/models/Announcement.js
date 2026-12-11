const {make,ref}=require("./factory");
module.exports=make('Announcement',{college:ref('College',{default:null,index:true}),title:{type:String,required:true,trim:true,maxlength:200},body:{type:String,required:true,maxlength:5000},audience:{type:String,enum:['all','student','faculty'],default:'all'}});
