const {make,ref}=require("./factory");
module.exports=make('AcademicSession',{college:ref('College',{required:true,index:true}),name:{type:String,required:true},startDate:{type:Date,required:true},endDate:{type:Date,required:true},isCurrent:{type:Boolean,default:false}});
