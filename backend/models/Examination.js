const {make,ref}=require("./factory");
module.exports=make('Examination',{college:ref('College',{required:true,index:true}),subject:ref('Subject',{required:true}),title:{type:String,required:true},type:{type:String,enum:['internal','midterm','final','practical'],default:'internal'},date:{type:Date,required:true},maxMarks:{type:Number,required:true,min:1}});
