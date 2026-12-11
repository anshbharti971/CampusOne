const {make,ref}=require("./factory");
module.exports=make('Course',{college:ref('College',{required:true,index:true}),department:ref('Department',{required:true}),name:{type:String,required:true,trim:true},code:{type:String,default:''},duration:{type:Number,min:1,max:10,default:4}},{indexes:[[{college:1,name:1},{unique:true}]]});
