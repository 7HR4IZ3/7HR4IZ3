
export default Vue.component("foot", {
    template: `
	<footer class="page-footer">
		<div class="container">
		  <div class="row justify-content-center mb-5">
			<div class="col-lg-3 py-3">
			  <h3>Digi<span class="text-primary">Gram.</span></h3>
			  <p>Lorem ipsum, dolor sit amet consectetur adipisicing elit.</p>
			</div>
			<div class="col-lg-3 py-3">
			  <h5>Quick Links</h5>
			  <ul class="footer-menu">
				<li><a href="#">How it works</a></li>
				<li><a href="#">Security</a></li>
				<li><a href="#">Pricing</a></li>
				<li><a href="#">Resources</a></li>
				<li><a href="#">Report a Bug</a></li>
			  </ul>
			</div>
			<div class="col-lg-3 py-3">
			  <h5>About Us</h5>
			  <ul class="footer-menu">
				<li><a href="#">About Us</a></li>
				<li><a href="#">Jobs</a></li>
				<li><a href="#">Our Teams</a></li>
				<li><a href="#">Testimonials</a></li>
				<li><a href="#">News & Press</a></li>
			  </ul>
			</div>
			<div class="col-lg-3 py-3">
			  <h5>Subscribe</h5>
			  <form action="#">
				<input type="text" class="form-control" placeholder="Enter your mail..">
			  </form>
	
			  <div class="sosmed-button mt-4">
				<a href="#" aria-label="Facebook"><span class="mai-logo-facebook-f"></span></a>
				<a href="#" aria-label="Twitter"><span class="mai-logo-twitter"></span></a>
				<a href="#" aria-label="Google"><span class="mai-logo-google"></span></a>
				<a href="#" aria-label="LinkedIn"><span class="mai-logo-linkedin"></span></a>
			  </div>
			</div>
		  </div>
	
		  <div class="row">
			<div class="col-sm-6 py-2">
			  <p id="copyright">&copy; 2020 MACode ID. All rights reserved</p>
			</div>
			<div class="col-sm-6 py-2 text-right">
			  <div class="d-inline-block px-3">
				<a href="#">Privacy</a>
			  </div>
			  <div class="d-inline-block px-3">
				<a href="#">Contact Us</a>
			  </div>
			</div>
		  </div>
		</div> <!-- .container -->
	  </footer> <!-- .page-footer -->	
`,

}
)