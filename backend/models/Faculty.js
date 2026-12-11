const {make,ref}=require("./factory");
module.exports=make('Faculty',{college:ref('College',{required:true,index:true}),user:ref('User',{required:true,unique:true}),employeeId:{type:String,required:true,trim:true},department:ref('Department',{required:true}),designation:{type:String,default:''},phone:{type:String,default:''}},{indexes:[[{college:1,employeeId:1},{unique:true}]]});
